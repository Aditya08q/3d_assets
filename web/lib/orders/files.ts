// Photos and 3D files that customers send with an order or a print request. They
// are kept in the database, only the signed-in owner can open them, and they are
// deleted when nobody orders or some time after the order is finished.
import { sql, type Sql } from '@/lib/server/db';
import { spend } from '@/lib/server/limits';
import { clean } from '@/lib/shop/schema';
import { Invalid } from '@/lib/shop/server/errors';
import { pictureType } from '@/lib/shop/server/store';

export const MAX_PHOTO = 8 * 1024 * 1024;
export const MAX_MODEL = 20 * 1024 * 1024;
export const MAX_FILES = 3;
/** Uploads nobody ordered with go after two days, the rest 60 days after the order is finished. */
const KEEP_LOOSE = '2 days';
const KEEP_FINISHED = '60 days';
/** Free databases are small: uploads stop before they can crowd out orders. */
const MAX_LOOSE = 200 * 1024 * 1024;
/** What one visitor may store in a day, so that nobody can use up the space alone.
 *  Enough for one brief with three of the largest models. */
const MAX_VISITOR = MAX_FILES * MAX_MODEL;
const DAY_MS = 24 * 3_600_000;
const maxStored = (): number => (Number(process.env.UPLOADS_MB) || 600) * 1024 * 1024;

export type FileType = 'jpg' | 'png' | 'webp' | 'stl' | 'obj';
export type FileInfo = { id: string; name: string; type: FileType; size: number };
const TYPES: Record<FileType, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', stl: 'model/stl', obj: 'model/obj' };

/** What a 3D file is, by its contents. Null when it is not an STL or OBJ. */
export function modelType(b: Buffer): 'stl' | 'obj' | null {
  if (b.length >= 134) {
    const n = b.readUInt32LE(80);
    if (n > 0 && 84 + n * 50 <= b.length && b.length <= 84 + n * 50 + 1024) return 'stl';
  }
  const head = b.subarray(0, 64 * 1024);
  if (head.includes(0)) return null;
  if (/^\s*solid\b/i.test(head.toString('latin1', 0, 400)) && b.includes('facet') && b.includes('vertex')) return 'stl';
  const line = (k: string): boolean => b.subarray(0, 2).toString('latin1') === `${k} ` || b.includes(`\n${k} `);
  return line('v') && line('f') ? 'obj' : null;
}

/** Saves an upload that belongs to nobody yet, and returns the number an order can claim it with. */
export async function keep(who: string, kind: 'photo' | 'model', typed: string, data: Uint8Array): Promise<FileInfo | 'full' | 'enough'> {
  const b = Buffer.from(data);
  const type = kind === 'photo' ? (pictureType(b) as FileType | null) : modelType(b);
  if (!type) throw new Invalid('File', kind === 'photo' ? 'Use a JPG, PNG or WebP picture.' : 'That file could not be read. Export your model as STL or OBJ.');
  const [room] = await sql<{ loose: number; all: number }>(
    'select coalesce(sum(size) filter (where order_id is null), 0)::float8 as loose, coalesce(sum(size), 0)::float8 as "all" from mark.files',
  );
  if (room.loose + b.length > MAX_LOOSE || room.all + b.length > maxStored()) return 'full';
  if (!(await spend('upload-size', who, DAY_MS, b.length, MAX_VISITOR))) return 'enough';
  const base = clean(typed.replace(/[\\/\n]/g, ' ')).replace(/\.[a-z0-9]{1,5}$/i, '').slice(0, 80);
  const name = `${base || (kind === 'photo' ? 'photo' : 'model')}.${type}`;
  const [r] = await sql<{ id: string }>('insert into mark.files (name, type, size, data) values ($1, $2, $3, $4) returning id', [name, type, b.length, b]);
  return { id: r.id, name, type, size: b.length };
}

/** Gives uploads to an order. Each can be claimed once, so nobody can attach another customer's file. */
export async function claim(q: Sql, order: string, ids: string[]): Promise<void> {
  const want = [...new Set(ids)];
  if (!want.length) return;
  const got = await q('update mark.files set order_id = $1 where id = any($2::uuid[]) and order_id is null returning id', [order, want]);
  if (got.length !== want.length) throw new Invalid('File', 'Your uploaded file is no longer saved. Choose it again, then send your order.');
}

export async function open(id: string): Promise<{ name: string; type: string; picture: boolean; data: Uint8Array<ArrayBuffer> } | null> {
  const [r] = await sql<{ name: string; type: FileType; data: Uint8Array }>('select name, type, data from mark.files where id = $1 and order_id is not null', [id]);
  return r ? { name: r.name, type: TYPES[r.type], picture: ['jpg', 'png', 'webp'].includes(r.type), data: new Uint8Array(r.data) } : null;
}

export async function tidyFiles(): Promise<void> {
  await sql('delete from mark.files where order_id is null and created_at < now() - $1::interval', [KEEP_LOOSE]);
  await sql('delete from mark.files f using mark.orders o where f.order_id = o.id and o.finished_at < now() - $1::interval', [KEEP_FINISHED]);
}
