// Where the catalog lives. The site ships with lib/shop/seed.json; the first save
// from the admin panel writes a full copy to SHOP_DATA_DIR and that copy is used
// from then on. Uploaded pictures and models sit next to it. To move to a
// database, replace this file: nothing else touches the disk.
//
// SHOP_DATA_DIR must be a folder that survives a deploy (a mounted disk). Hosts
// with a read-only disk can show the shop but not save changes, and the admin
// panel says so.
import { createHash, randomBytes } from 'node:crypto';
import { access, constants, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { catalog as check } from '../schema';
import seed from '../seed.json';
import type { Catalog } from '../types';
import { ReadOnly } from './errors';

const DIR = path.resolve(/* turbopackIgnore: true */ process.env.SHOP_DATA_DIR || path.join(process.cwd(), 'scratch', 'shop'));
const FILE = path.join(DIR, 'catalog.json');
const MEDIA = path.join(DIR, 'media');
const BACKUPS = path.join(DIR, 'backups');
const KEEP = 30;

const SEED: Catalog = check(seed);
let cache: { key: string; data: Catalog } | null = null;

const missing = (e: unknown): boolean => (e as NodeJS.ErrnoException).code === 'ENOENT';
const refuses = (e: unknown): boolean => ['EROFS', 'EACCES', 'EPERM'].includes((e as NodeJS.ErrnoException).code ?? '');

/** The current catalog. Treat it as read-only: changes go through update(). */
export async function read(): Promise<Catalog> {
  try {
    const s = await stat(FILE);
    const key = `${s.mtimeMs}:${s.size}:${s.ino}`;
    if (cache?.key !== key) cache = { key, data: check(JSON.parse(await readFile(FILE, 'utf8'))) };
    return cache.data;
  } catch (e) {
    if (missing(e)) return SEED;
    throw e;
  }
}

async function writable<T>(job: () => Promise<T>): Promise<T> {
  try {
    return await job();
  } catch (e) {
    if (refuses(e)) throw new ReadOnly('This host does not let the site save files.');
    throw e;
  }
}
/** A reader sees the old file or the new one, never half of one. */
async function replace(file: string, data: string | Uint8Array): Promise<void> {
  const tmp = `${file}.${randomBytes(6).toString('hex')}.tmp`;
  try {
    await writeFile(tmp, data, { mode: 0o600 });
    await rename(tmp, file);
  } catch (e) {
    await rm(tmp, { force: true });
    throw e;
  }
}
const backups = async (): Promise<string[]> => {
  try {
    return (await readdir(BACKUPS)).filter((f) => /^\d{15}\.json$/.test(f)).sort();
  } catch (e) {
    if (missing(e)) return [];
    throw e;
  }
};

let queue: Promise<unknown> = Promise.resolve();
/** One save at a time, so two quick edits cannot overwrite each other. */
function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}

/** Change the catalog. The previous version is kept so the change can be undone. */
export function update(change: (draft: Catalog) => void): Promise<Catalog> {
  return inTurn(() =>
    writable(async () => {
      const now = await read();
      const draft = structuredClone(now);
      change(draft);
      draft.rev = now.rev + 1;
      draft.updatedAt = new Date().toISOString();
      const next = check(draft);
      await mkdir(BACKUPS, { recursive: true });
      await replace(path.join(BACKUPS, `${String(now.rev).padStart(15, '0')}.json`), JSON.stringify(now));
      await replace(FILE, JSON.stringify(next));
      const old = await backups();
      await Promise.all(old.slice(0, Math.max(0, old.length - KEEP)).map((f) => rm(path.join(BACKUPS, f), { force: true })));
      return next;
    }),
  );
}

/** Go back to the version before the last change. False when there is nothing to undo. */
export function undo(): Promise<boolean> {
  return inTurn(() =>
    writable(async () => {
      const last = (await backups()).at(-1);
      if (!last) return false;
      const file = path.join(BACKUPS, last);
      const prev = check(JSON.parse(await readFile(file, 'utf8')));
      await replace(FILE, JSON.stringify(prev));
      await rm(file, { force: true });
      return true;
    }),
  );
}

export async function status(): Promise<{ canSave: boolean; undos: number }> {
  try {
    await mkdir(DIR, { recursive: true });
    await access(DIR, constants.W_OK);
    return { canSave: true, undos: (await backups()).length };
  } catch (e) {
    if (refuses(e) || missing(e)) return { canSave: false, undos: 0 };
    throw e;
  }
}

const TYPES = { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', json: 'application/json' } as const;
type Ext = keyof typeof TYPES;

/** What a file is, from its first bytes. The name and type the browser claims are ignored. */
export function pictureType(b: Uint8Array): Ext | null {
  const s = Buffer.from(b.buffer, b.byteOffset, Math.min(b.byteLength, 12)).toString('latin1');
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'webp';
  if (s.startsWith('\xff\xd8\xff')) return 'jpg';
  if (s.startsWith('\x89PNG\r\n\x1a\n')) return 'png';
  return null;
}

/** Save an upload under the hash of its contents and return its address. */
export async function saveMedia(data: Uint8Array, ext: Ext): Promise<string> {
  const name = `${createHash('sha256').update(data).digest('hex').slice(0, 32)}.${ext}`;
  await writable(async () => {
    await mkdir(MEDIA, { recursive: true });
    await replace(path.join(MEDIA, name), data);
  });
  return `/media/${name}`;
}

export async function readMedia(name: string): Promise<{ data: Uint8Array<ArrayBuffer>; type: string } | null> {
  const ext = /^[0-9a-f]{32}\.(webp|jpg|png|json)$/.exec(name)?.[1] as Ext | undefined;
  if (!ext) return null;
  try {
    return { data: new Uint8Array(await readFile(path.join(MEDIA, name))), type: TYPES[ext] };
  } catch (e) {
    if (missing(e)) return null;
    throw e;
  }
}
