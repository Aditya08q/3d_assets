// Shop rules that need no server: what may enter the catalog, prices, search
// and paging, the admin password and the sign-in token.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { catalog, meshFile, product, slug } from '../lib/shop/schema.ts';
import { fresh, lowest, priceOf } from '../lib/shop/price.ts';
import { categories, PAGE, readQuery, search } from '../lib/shop/query.ts';
import { Attempts, checkPassword, checkToken, hashPassword, isHash, makeToken } from '../lib/shop/server/password.ts';

const web = fileURLToPath(new URL('..', import.meta.url));
const seed = JSON.parse(readFileSync(`${web}lib/shop/seed.json`, 'utf8'));
const good = (change = {}) => ({ ...structuredClone(seed.items[0]), ...change });
const all = (q = {}) => ({ cat: '', q: '', sort: 'top', page: 1, ...q });

test('the catalog we ship is valid and every file it names exists', () => {
  const c = catalog(seed);
  assert.deepEqual(c.items.length, seed.items.length);
  for (const p of c.items) {
    for (const f of [p.photo, p.photo2, p.wide, p.model?.src]) if (f) assert.ok(existsSync(`${web}public${f}`), `${p.id}: ${f}`);
  }
});

test('designs by other people always carry a designer, a link and a licence that allows selling', () => {
  for (const p of catalog(seed).items) {
    if (!p.credit) continue;
    assert.ok(p.credit.by && p.credit.title);
    assert.match(p.credit.url, /^https:\/\//);
    assert.doesNotMatch(p.credit.licence, /\bNC\b|NonCommercial/);
  }
  const credit = { title: 'Dragon', by: 'Someone', url: 'https://example.com/a', licence: 'CC BY-NC 4.0', licenceUrl: 'https://example.com/l', note: '' };
  assert.throws(() => product(good({ credit })), /licence/i);
  assert.throws(() => product(good({ credit: { ...credit, licence: 'CC BY 4.0', url: 'data:text/html,x' } })), /https/);
  assert.throws(() => product(good({ credit: { ...credit, licence: 'CC BY 4.0', by: '' } })), /Designer/);
});

test('bad products are refused and unknown keys are dropped', () => {
  for (const [change, why] of [
    [{ name: '' }, /Name/],
    [{ price: 0 }, /Price/],
    [{ price: '10' }, /Price/],
    [{ price: Number.NaN }, /Price/],
    [{ id: '../x' }, /id/],
    [{ bg: 'red;background:url(//x)' }, /colour/],
    [{ ways: [] }, /colour/],
    [{ ways: [{ name: 'A', c: ['url(x)'] }] }, /colour/],
    [{ photo: 'https://example.com/a.png' }, /Photo/],
    [{ photo: '/media/../../secret.png' }, /Photo/],
    [{ model: { kind: 'mesh', src: '//example.com/a.json' } }, /3D model/],
    [{ about: 'x'.repeat(1201) }, /Description/],
  ])
    assert.throws(() => product(good(change)), why, JSON.stringify(change).slice(0, 60));
  const p = product(good({ evil: 1, name: '  Lamp\u202e\u0000 ' }));
  assert.equal(p.evil, undefined);
  assert.equal(p.name, 'Lamp');
});

test('ids come from the name and never clash', () => {
  assert.equal(slug('Ganesha Lamp!', () => false), 'ganesha-lamp');
  assert.equal(slug('Ganesha Lamp', (s) => s === 'ganesha-lamp'), 'ganesha-lamp-2');
  assert.equal(slug('गणेश', () => false), 'item');
  assert.equal(slug('New', () => false), 'new-2');
});

test('prices: sizes, long names and the lowest price', () => {
  const p = { price: 500, sizes: [{ name: 'S', k: 0.8, len: 1 }, { name: 'M', k: 1, len: 1 }, { name: 'L', k: 2, len: 1 }] };
  assert.deepEqual([0, 1, 2].map((size) => priceOf(p, { size, text: [] })), [399, 500, 999]);
  assert.equal(fresh(p).size, 1);
  assert.equal(lowest(p), 399);
  const n = { price: 800, fields: [{ label: 'Name', sample: 'AARAV', max: 9 }], extra: { free: 5, each: 90 } };
  assert.equal(priceOf(n, { size: 0, text: ['AARAV'] }), 800);
  assert.equal(priceOf(n, { size: 0, text: ['A A R A V I'] }), 890);
});

test('search, filters and paging hold up with 3,000 products, and hidden ones never show', () => {
  const c = structuredClone(seed);
  c.items = Array.from({ length: 3000 }, (_, i) => ({ ...good(), id: `p-${i}`, name: `Lamp number ${i}`, price: 100 + i, sizes: undefined, live: i % 10 !== 0 }));
  const first = search(c, all());
  assert.equal(first.total, 2700);
  assert.equal(first.items.length, PAGE);
  assert.equal(first.pages, Math.ceil(2700 / PAGE));
  const seen = new Set();
  for (let page = 1; page <= first.pages; page++) search(c, all({ page })).items.forEach((p) => seen.add(p.id));
  assert.equal(seen.size, 2700);
  assert.ok(!seen.has('p-10'));
  assert.equal(search(c, all({ sort: 'low' })).items[0].price, 101);
  assert.equal(search(c, all({ q: 'number 2999' })).total, 1);
  assert.equal(search(c, all({ cat: 'desk' })).total, 0);
  assert.deepEqual(categories(c).map((k) => k.id), ['lamps']);
  assert.deepEqual(readQuery((k) => ({ page: '-4', sort: 'x', q: ' a ' })[k]), all({ q: 'a' }));
});

test('mesh files must be well formed', () => {
  const b = (a) => Buffer.from(a.buffer).toString('base64');
  const part = { c: 0, v: b(Int16Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0)), i: b(Uint16Array.of(0, 1, 2)) };
  assert.equal(meshFile({ parts: [part] }).parts.length, 1);
  assert.throws(() => meshFile({ parts: [] }));
  assert.throws(() => meshFile({ parts: [{ ...part, i: b(Uint16Array.of(0, 1, 3)) }] }), 'an index past the last point');
  assert.throws(() => meshFile({ parts: [{ ...part, v: '<script>' }] }));
});

test('password hashes and sign-in tokens', async () => {
  const hash = await hashPassword('a long enough password');
  assert.ok(isHash(hash));
  assert.ok(await checkPassword('a long enough password', hash));
  assert.ok(!(await checkPassword('a long enough passwore', hash)));
  assert.ok(!(await checkPassword('x', 'plain text')));
  const t = makeToken('key', 1000, 5000);
  assert.ok(checkToken(t, 'key', 5500));
  assert.ok(!checkToken(t, 'key', 6001), 'expired');
  assert.ok(!checkToken(t, 'other key', 5500), 'signed with another key');
  const [exp, ...rest] = t.split('.');
  assert.ok(!checkToken([`z${exp.slice(1)}`, ...rest].join('.'), 'key', 5500), 'later expiry pasted in');
  assert.ok(!checkToken('', 'key'));
});

test('five wrong passwords lock that caller out for a while', () => {
  const a = new Attempts(5, 1000);
  for (let i = 0; i < 4; i++) a.fail('1.1.1.1', 0);
  assert.equal(a.wait('1.1.1.1', 1), 0);
  a.fail('1.1.1.1', 0);
  assert.ok(a.wait('1.1.1.1', 1) > 0);
  assert.equal(a.wait('2.2.2.2', 1), 0);
  assert.equal(a.wait('1.1.1.1', 1001), 0);
});
