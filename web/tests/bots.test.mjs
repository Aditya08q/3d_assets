// Every question the AI demo suggests must get a real scripted answer from the
// same agent, never the "not in this preview" fallback or an unrelated reply.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOTS } from '../lib/content/bots.ts';

test('every suggested question has a scripted answer', () => {
  for (const [key, bot] of Object.entries(BOTS))
    for (const q of [...bot.chips, ...bot.kb.flatMap((a) => a.next)])
      assert.ok(bot.kb.some((a) => a.match.test(q.toLowerCase())), `${key}: "${q}" has no answer`);
});

test('an answer never suggests the question that was just answered', () => {
  for (const [key, bot] of Object.entries(BOTS))
    for (const a of bot.kb)
      for (const q of a.next) assert.notEqual(bot.kb.find((x) => x.match.test(q.toLowerCase())), a, `${key}: "${q}" loops back`);
});
