// The AI agent demo: four preset agents with scripted answers, plus an optional
// live mode when the page runs inside a host that offers model sampling
// (window.claude.use('sample')). Every message is rendered as text, never HTML;
// live replies are capped and only the last 12 turns are sent (AI-GUIDELINES §4).
import { BOTS, SYS, type BotKey } from '@/lib/content/bots';
import { byId, closestFrom, h, input, qsa } from './dom';
import { wait } from './env';
import { SND } from './sound';

type Turn = { role: 'user' | 'assistant'; content: string };
type SampleErr = { code?: string; text?: string };
type Sample = (turns: Turn[], opts: { cache: boolean; modelTier: string; onText: (p: { text: string }) => void }) => Promise<{ text: string }>;
type HostWindow = Window & { claude?: { use?: (cap: string) => Promise<Sample | null | undefined> } };

const LIVE_CODES = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled']);
const isKey = (k: string | undefined): k is BotKey => !!k && k in BOTS;

export function initChat(): void {
  let bot: BotKey = 'shop';
  let busy = false;
  let hist: Turn[] = [];
  let SAMPLE: Sample | null = null;
  const msgs = byId('msgs');

  const addMsg = (cls: string, ...kids: (Node | string)[]): HTMLDivElement => {
    const m = h('div', { className: 'm ' + cls }, ...kids);
    msgs.appendChild(m);
    msgs.scrollTop = 1e6;
    return m;
  };

  async function say(txt: string, chips?: string[], card?: number): Promise<void> {
    const t = addMsg('b t', h('i'), h('i'), h('i'));
    await wait(650 + Math.min(txt.length * 12, 900));
    t.remove();
    SND.blip(1250, 0.08, 0.04, 'sine', 1650);
    hist.push({ role: 'assistant', content: txt });
    addMsg(
      'b',
      txt,
      ...(card ? [h('div', { className: 'card' }, h('i'), h('div', null, h('b', null, 'Linen overshirt · Olive'), h('br'), 'Size M · ₹2,490'))] : []),
      ...(chips ? [h('div', { className: 'chips' }, ...chips.map((c) => h('button', { attrs: { type: 'button' } }, c)))] : []),
    );
  }

  async function askLive(sample: Sample): Promise<boolean> {
    const b = BOTS[bot];
    const m = addMsg('b', 'Thinking…');
    m.style.opacity = '.6';
    const turns: Turn[] = [
      { role: 'user', content: SYS[bot] + '\n\nStay in character. Reply in plain text with no markdown, at most 70 words, friendly and concise. The conversation follows.' },
      ...hist.slice(-12),
    ];
    if (turns[1] && turns[1].role === 'user') turns.splice(1, 0, { role: 'assistant', content: b.open });
    try {
      const r = await sample(turns, {
        cache: false,
        modelTier: 'quick',
        onText: ({ text }) => {
          m.style.opacity = '1';
          m.textContent = text;
          msgs.scrollTop = 1e6;
        },
      });
      m.textContent = r.text.trim();
      hist.push({ role: 'assistant', content: r.text.trim() });
      SND.blip(1250, 0.08, 0.04, 'sine', 1650);
      return true;
    } catch (err) {
      const e = (err ?? {}) as SampleErr;
      if (e.code && LIVE_CODES.has(e.code)) {
        SAMPLE = null;
        liveUI();
      }
      if (e.text) {
        m.textContent = e.text + ' …';
        hist.push({ role: 'assistant', content: e.text });
        return true;
      }
      m.remove();
      if (e.code === 'rate_limited') {
        addMsg('b', "I'm getting a lot of questions right now. Try again in a minute.");
        return true;
      }
      return false;
    }
  }

  async function ask(q: string, typed = false): Promise<void> {
    if (busy || !q.trim()) return;
    busy = true;
    addMsg('u', q);
    hist.push({ role: 'user', content: q });
    SND.blip(900, 0.06, 0.03);
    if (typed && SAMPLE && (await askLive(SAMPLE))) {
      busy = false;
      return;
    }
    const hit = BOTS[bot].kb.find(([r]) => r.test(q.toLowerCase()));
    await say(hit ? hit[1] : "Good question. I'll pass that to a teammate with your chat so far, so you won't have to repeat yourself. Anything else meanwhile?", undefined, hit?.[2]);
    busy = false;
  }

  async function startBot(k: BotKey): Promise<void> {
    bot = k;
    hist = [];
    const b = BOTS[k];
    byId('agname').textContent = b.name;
    msgs.replaceChildren();
    qsa('#presets button').forEach((x) => x.classList.toggle('on', x.dataset.k === k));
    busy = true;
    await say(b.open, b.chips);
    hist = [];
    busy = false;
  }

  function liveUI(): void {
    byId('live').hidden = !SAMPLE;
    byId('chatnote').textContent = SAMPLE
      ? 'Live demo: questions you type are answered by Claude in character. Quick-reply buttons are scripted.'
      : 'Scripted preview with sample answers. A live build connects to your own data.';
    input('chatin').placeholder = SAMPLE ? 'Type anything, the agent answers live…' : 'Ask the agent anything…';
  }

  try {
    const host = (window as HostWindow).claude;
    host?.use?.('sample')
      .then((fn) => {
        SAMPLE = fn || null;
        liveUI();
      })
      .catch(() => {});
  } catch {
    /* no host */
  }

  byId('presets').addEventListener('click', (e) => {
    const b = closestFrom(e, 'button');
    if (b && !busy && isKey(b.dataset.k)) void startBot(b.dataset.k);
  });
  msgs.addEventListener('click', (e) => {
    const b = closestFrom(e, '.chips button');
    if (b) void ask(b.textContent ?? '');
  });
  byId('chatf').addEventListener('submit', (e) => {
    e.preventDefault();
    const box = input('chatin');
    const v = box.value;
    box.value = '';
    void ask(v, true);
  });
  let started = false;
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !started) {
      started = true;
      void startBot('shop')
        .then(() => wait(900))
        .then(() => ask('Where is my order?'));
      io.disconnect();
    }
  });
  io.observe(msgs);
}
