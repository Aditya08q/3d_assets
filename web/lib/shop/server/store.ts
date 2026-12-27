// Where the catalog lives: Postgres, one row per saved version. The newest row is
// what the shop shows; older ones are what "Undo last change" goes back to. Until
// the first save, the site shows lib/shop/seed.json. Uploaded pictures and models
// are rows too, so a backup of the database is a backup of the whole shop.
//
// Without a database the shop still works from the seed file, and the admin panel
// says that it cannot save.
import { createHash } from 'node:crypto';
import { sql, tx, type Sql } from '@/lib/server/db';
import { hasDatabase } from '@/lib/server/mode';
import { catalog as check } from '../schema';
import seed from '../seed.json';
import type { Catalog } from '../types';
import { ReadOnly } from './errors';

const KEEP = 30;
/** How long this process trusts its copy before asking whether there is a newer one. */
const FRESH_MS = 2000;
/** After this long, a visitor waits for the answer instead of seeing the old copy. */
const STALE_MS = 60_000;
const MEDIA_CACHE = 32 * 1024 * 1024;

const SEED: Catalog = check(seed);
type Held = { id: number; data: Catalog; at: number };
type File = { data: Uint8Array<ArrayBuffer>; type: string };
// Next.js can load this file more than once in one process, and every copy must
// see a save at once, so the state is kept on globalThis. server.mjs reads
// markCatalogId to know when a page it kept is out of date.
type State = { now?: Held; asking?: Promise<Held>; files: Map<string, File>; size: number };
const g = globalThis as typeof globalThis & { markShop?: State; markCatalogId?: () => Promise<number> };
const state: State = (g.markShop ??= { files: new Map(), size: 0 });

async function newest(q: Sql, have?: Held): Promise<Held> {
  const [r] = await q<{ id: number; data: unknown }>(
    'select id, case when id = $1::int then null else data end as data from mark.catalog order by id desc limit 1',
    [have?.id ?? 0],
  );
  if (!r) return { id: 0, data: SEED, at: Date.now() };
  return { id: r.id, data: have && r.id === have.id ? have.data : check(r.data), at: Date.now() };
}
function ask(): Promise<Held> {
  if (state.asking) return state.asking;
  const before = state.now;
  state.asking = newest(sql, before)
    // If a save finished while this was on its way, the save is the newer one.
    .then((h) => (state.now === before ? (state.now = h) : (state.now ?? h)))
    .finally(() => (state.asking = undefined));
  return state.asking;
}

async function current(): Promise<Held> {
  if (!hasDatabase()) return { id: 0, data: SEED, at: 0 };
  const h = state.now;
  if (!h) return ask();
  const age = Date.now() - h.at;
  if (age < FRESH_MS) return h;
  const next = ask().catch((e: unknown) => {
    // The database is away: keep showing what we have, and ask again shortly.
    console.error('catalog refresh failed:', e instanceof Error ? e.message : 'unknown error');
    h.at = Date.now();
    return h;
  });
  return age < STALE_MS ? h : next;
}
g.markCatalogId = async () => (await current()).id;

/** The current catalog. Treat it as read-only: changes go through update(). */
export const read = async (): Promise<Catalog> => (await current()).data;
/** For the admin panel: always the newest saved version. */
export const readNewest = async (): Promise<Catalog> => (hasDatabase() ? (await ask()).data : SEED);

/** One save at a time, on every server, so two quick edits cannot overwrite each other. */
async function inTurn(job: (q: Sql) => Promise<Held | null>): Promise<Held | null> {
  if (!hasDatabase()) throw new ReadOnly('There is no database to save to.');
  const h = await tx(async (q) => {
    await q('select pg_advisory_xact_lock(7201)');
    return job(q);
  });
  if (h) state.now = { ...h, at: Date.now() };
  return h;
}
const insert = async (q: Sql, c: Catalog): Promise<number> =>
  (await q<{ id: number }>('insert into mark.catalog (data) values ($1::jsonb) returning id', [JSON.stringify(c)]))[0].id;

/** Change the catalog. The previous version is kept so the change can be undone. */
export async function update(change: (draft: Catalog) => void): Promise<void> {
  await inTurn(async (q) => {
    const now = await newest(q);
    const draft = structuredClone(now.data);
    change(draft);
    draft.rev = now.data.rev + 1;
    draft.updatedAt = new Date().toISOString();
    const data = check(draft);
    if (!now.id) await insert(q, now.data);
    const id = await insert(q, data);
    await q('delete from mark.catalog where id not in (select id from mark.catalog order by id desc limit $1)', [KEEP + 1]);
    return { id, data, at: 0 };
  });
}

/** Go back to the version before the last change. False when there is nothing to undo. */
export async function undo(): Promise<boolean> {
  const h = await inTurn(async (q) => {
    const [, before] = await q<{ id: number }>('select id from mark.catalog order by id desc limit 2');
    if (!before) return null;
    await q('delete from mark.catalog where id > $1', [before.id]);
    return newest(q);
  });
  return h !== null;
}

export async function status(): Promise<{ canSave: boolean; undos: number }> {
  if (!hasDatabase()) return { canSave: false, undos: 0 };
  const [{ n }] = await sql<{ n: number }>('select count(*)::int as n from mark.catalog');
  return { canSave: true, undos: Math.max(0, n - 1) };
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
  if (!hasDatabase()) throw new ReadOnly('There is no database to save to.');
  const name = `${createHash('sha256').update(data).digest('hex').slice(0, 32)}.${ext}`;
  await sql('insert into mark.media (name, data) values ($1, $2) on conflict (name) do nothing', [name, Buffer.from(data)]);
  return `/media/${name}`;
}

export async function readMedia(name: string): Promise<File | null> {
  const ext = /^[0-9a-f]{32}\.(webp|jpg|png|json)$/.exec(name)?.[1] as Ext | undefined;
  if (!ext || !hasDatabase()) return null;
  const kept = state.files.get(name);
  if (kept) return kept;
  const [r] = await sql<{ data: Uint8Array }>('select data from mark.media where name = $1', [name]);
  if (!r) return null;
  const f: File = { data: new Uint8Array(r.data), type: TYPES[ext] };
  // Names are hashes of the contents, so a kept file can never be out of date.
  if (!state.files.has(name) && f.data.byteLength < MEDIA_CACHE / 4) {
    state.files.set(name, f);
    state.size += f.data.byteLength;
    for (const [k, old] of state.files) {
      if (state.size <= MEDIA_CACHE) break;
      state.files.delete(k);
      state.size -= old.data.byteLength;
    }
  }
  return f;
}
