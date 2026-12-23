// The print order rules: impossible combinations are corrected, prices move the
// right way, and the spec sheet the team receives names every choice.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MATS, OPTS, PRESETS, START, matOf, price, settle, sheet, warnings } from '../lib/content/printing.ts';

const spec = (change = {}) => ({ ...START, ...change });
const PART = { name: 'part.stl', size: '10 × 10 × 10 mm' };

test('every product preset is a combination that can be made', () => {
  for (const [v] of OPTS.product) {
    assert.ok(PRESETS[v], `no preset for ${v}`);
    assert.deepEqual(settle(spec({ colour: 'Natural', ...PRESETS[v] })), [], v);
  }
});

test('choices a material cannot take are corrected and explained', () => {
  const a = spec({ mat: 'clear', finish: 'paint', colour: 'Vermilion' });
  assert.equal(settle(a).length, 2);
  assert.deepEqual([a.finish, a.colour], ['raw', 'Natural']);
  const b = spec({ mat: 'nylon', layer: '2', second: 'two', colour: 'Natural' });
  settle(b);
  assert.deepEqual([b.layer, b.second], ['1', 'none']);
});

test('every suggested switch clears the warning', () => {
  for (const [use] of OPTS.use)
    for (const mat of MATS)
      for (const w of warnings(spec({ use, mat: mat.id }))) if (w.to) assert.deepEqual(warnings(spec({ use, mat: matOf(w.to).id })), []);
});

test('price rows add up, and options, speed and quantity move the total', () => {
  const base = price(spec(), 50);
  assert.equal(base.total, base.each);
  const full = price(spec({ inserts: 4, magnets: 2, textStyle: 'raised', assemble: true, fit: 'tight', pack: 'gift', second: 'two' }), 50);
  assert.ok(Math.abs(full.rows.reduce((t, r) => t + r[1], 0) - full.each) < 1e-9);
  assert.ok(full.each > base.each);
  assert.ok(price(spec({ speed: 'fast' }), 50).total > base.total);
  assert.ok(price(spec({ qty: 10 }), 50).total < base.total * 10);
});

test('the spec sheet carries every choice, including free text', () => {
  const text = JSON.stringify(
    sheet(spec({ inserts: 4, insertSize: 'M4', magnets: 2, textStyle: 'engraved', text: 'MARK', assemble: true, qty: 12, trial: true, date: '2027-01-15', pin: '302001', secret: true, notes: 'Fits a 20 mm pipe', colour: 'Custom', custom: '#123456', finish: 'paint' }), PART),
  );
  for (const x of ['part.stl', PART.size, 'PLA', '#123456', '4 × M4', 'Engraved · MARK', 'Test piece first', '2027-01-15', '302001', 'Confidential', 'Fits a 20 mm pipe']) assert.ok(text.includes(x), x);
});
