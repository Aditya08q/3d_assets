// The AI agent demo: four preset agents with scripted answers, plus an optional
// live mode when the page runs inside a host that offers model sampling
// (window.claude.use('sample')). Every message is rendered as text, never HTML;
// live replies are capped and only the last 12 turns are sent (AI-GUIDELINES §4).
import { BOTS, SYS, type Answer, type BotKey, type FlowNode, type Step } from '@/lib/content/bots';
import { openBrief } from './brief';
import { byId, closestFrom, h, input, qsa } from './dom';
import { wait } from './env';
import { SND } from './sound';

type Turn = { role: 'user' | 'assistant'; content: string };
type SampleErr = { code?: string; text?: string };
type Sample = (turns: Turn[], opts: { cache: boolean; modelTier: string; onText: (p: { text: string }) => void }) => Promise<{ text: string }>;
type HostWindow = Window & { claude?: { use?: (cap: string) => Promise<Sample | null | undefined> } };

type Chat = {
  k: BotKey;
  pane: HTMLDivElement;
  hist: Turn[];
  busy: boolean;
  chips: readonly string[];
  steps: Step[];
  /** Bumped by "Start over", so answers still on their way are dropped. */
  run: number;
};

/** Ids of the diagram nodes drawn by FlowContent (components/art/Scenes). */
const NODE_ID: Record<FlowNode, string> = { data: 'fn2', cal: 'fn3', wa: 'fn4' };
const LIVE_CODES = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled']);
const isKey = (k: string | undefined): k is BotKey => !!k && k in BOTS;

export function initChat(): void {
  let SAMPLE: Sample | null = null;
  const msgs = byId('msgs');
  const sugs = byId('sugs');
  const log = byId('aglog');
  const box = input('chatin');
  const sendBtn = byId<HTMLButtonElement>('chatsend');

  // Each agent keeps its own conversation, so switching tabs loses nothing. An
  // answer that is still on its way lands in the conversation it belongs to.
  const newChat = (k: BotKey): Chat => ({ k, pane: h('div', { className: 'pane' }), hist: [], busy: false, chips: [], steps: [], run: 0 });
  const chats = new Map<BotKey, Chat>();
  let cur = newChat('shop');
  chats.set('shop', cur);

  const toEnd = (c: Chat): void => {
    if (c === cur) msgs.scrollTop = msgs.scrollHeight;
  };
  const addMsg = (c: Chat, cls: string, ...kids: (Node | string)[]): HTMLDivElement => {
    const m = h('div', { className: 'm ' + cls }, ...kids);
    c.pane.appendChild(m);
    toEnd(c);
    return m;
  };

  // ---- suggested questions + send button ----
  function drawInput(): void {
    sugs.replaceChildren(...cur.chips.map((t) => h('button', { attrs: { type: 'button' } }, t)));
    sugs.classList.toggle('wait', cur.busy);
    sendBtn.disabled = cur.busy || !box.value.trim();
    byId<HTMLButtonElement>('chatre').hidden = !cur.hist.length;
  }

  // ---- "Watch it work" panel ----
  function light(node: FlowNode | null): void {
    qsa<SVGElement>('#flow .fnode').forEach((n) => n.classList.toggle('lit', !!node && n.id === NODE_ID[node]));
  }
  function drawLog(fresh = 0): void {
    byId('aglogempty').hidden = cur.steps.length > 0;
    const shown = cur.steps.slice(-4);
    log.replaceChildren(
      ...shown.map(([, tool, text], i) => h('li', { className: i >= shown.length - fresh ? 'new' : '' }, h('b', null, tool), h('span', null, text))),
    );
    log.hidden = !shown.length;
  }
  /** Play the steps in the panel, and in the typing bubble on small screens (the panel is off-screen there). */
  async function act(c: Chat, run: number, steps: readonly Step[], bubble?: HTMLElement): Promise<void> {
    const now = h('span', { className: 'tact' });
    bubble?.append(now);
    for (const s of steps) {
      if (c.run !== run) return;
      c.steps.push(s);
      now.textContent = `${s[1]}: ${s[2]}`;
      toEnd(c);
      if (c === cur) {
        light(s[0]);
        drawLog(1);
      }
      await wait(620);
    }
    if (c === cur) light(null);
  }

  const typing = (c: Chat): HTMLDivElement => addMsg(c, 'b t', h('i'), h('i'), h('i'));

  function reply(c: Chat, txt: string, a?: Answer): void {
    SND.blip(1250, 0.08, 0.04, 'sine', 1650);
    c.hist.push({ role: 'assistant', content: txt });
    addMsg(
      c,
      'b',
      txt,
      ...(a?.card ? [h('div', { className: 'card' }, h('i'), h('div', null, h('b', null, 'Linen overshirt · Olive'), h('br'), 'Size M · ₹2,490'))] : []),
      ...(a?.go ? [h('a', { className: 'mgo', attrs: { href: '#' + a.go[0] } }, a.go[1])] : []),
    );
  }

  /** True when the live model answered (or explained why it can't right now). */
  async function askLive(c: Chat, run: number, sample: Sample): Promise<boolean> {
    const m = typing(c);
    const show = (text: string): void => {
      m.classList.remove('t');
      m.textContent = text;
      toEnd(c);
    };
    const turns: Turn[] = [
      { role: 'user', content: SYS[c.k] + '\n\nStay in character. Reply in plain text with no markdown, at most 70 words, friendly and concise. The conversation follows.' },
      { role: 'assistant', content: BOTS[c.k].open },
      ...c.hist.slice(-12),
    ];
    try {
      const r = await sample(turns, { cache: false, modelTier: 'quick', onText: ({ text }) => show(text) });
      show(r.text.trim());
      c.hist.push({ role: 'assistant', content: r.text.trim() });
      SND.blip(1250, 0.08, 0.04, 'sine', 1650);
      await act(c, run, [['data', 'Claude', 'Wrote this answer live']]);
      return true;
    } catch (err) {
      const e = (err ?? {}) as SampleErr;
      if (e.code && LIVE_CODES.has(e.code)) {
        SAMPLE = null;
        liveUI();
      }
      if (e.text) {
        show(e.text + ' …');
        c.hist.push({ role: 'assistant', content: e.text });
        return true;
      }
      m.remove();
      if (e.code === 'rate_limited') {
        addMsg(c, 'b', "I'm getting a lot of questions right now. Try again in a minute.");
        return true;
      }
      return false;
    }
  }

  async function ask(q: string, typed = false): Promise<void> {
    const c = cur;
    if (c.busy || !q.trim()) return;
    const run = c.run;
    const b = BOTS[c.k];
    c.busy = true;
    addMsg(c, 'u', q);
    c.hist.push({ role: 'user', content: q });
    SND.blip(900, 0.06, 0.03);
    drawInput();
    if (!(typed && SAMPLE && (await askLive(c, run, SAMPLE)))) {
      const a = b.kb.find((x) => x.match.test(q.toLowerCase()));
      const t = typing(c);
      await wait(450);
      if (a) await act(c, run, a.steps, t);
      t.remove();
      if (c.run !== run) return;
      reply(c, a ? a.say : "That one isn't in this short preview. A real agent would answer from your own data, or pass the chat to a teammate. Try one of the questions below.", a);
      c.chips = a ? a.next : b.chips;
    }
    if (c.run !== run) return;
    c.busy = false;
    if (c === cur) drawInput();
  }

  /** Show an agent's conversation, greeting the visitor the first time. */
  function open(k: BotKey, fresh = false): void {
    const old = chats.get(k);
    if (fresh && old) old.run++;
    cur = (!fresh && old) || newChat(k);
    chats.set(k, cur);
    const b = BOTS[k];
    if (!cur.pane.childElementCount) {
      addMsg(cur, 'b', b.open);
      cur.chips = b.chips;
    }
    byId('agname').textContent = b.name;
    qsa('#presets button').forEach((x) => {
      x.classList.toggle('on', x.dataset.k === k);
      x.setAttribute('aria-pressed', String(x.dataset.k === k));
    });
    msgs.replaceChildren(cur.pane);
    toEnd(cur);
    light(null);
    drawLog();
    drawInput();
  }

  function liveUI(): void {
    byId('live').hidden = !SAMPLE;
    byId('chatnote').textContent = SAMPLE
      ? 'Live demo: questions you type are answered by Claude in character. Suggested questions are scripted, and their actions are examples.'
      : 'Scripted preview. The answers and actions are examples, and a live build connects to your own tools.';
    box.placeholder = SAMPLE ? 'Type anything, the agent answers live…' : 'Ask the agent anything…';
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
    const k = closestFrom(e, 'button')?.dataset.k;
    if (isKey(k) && k !== cur.k) open(k);
  });
  sugs.addEventListener('click', (e) => {
    const b = closestFrom<HTMLButtonElement>(e, 'button');
    if (!b) return;
    const keyboard = b.matches(':focus-visible');
    void ask(b.textContent ?? '').then(() => {
      // The buttons are redrawn after each answer: keep keyboard users in place.
      if (keyboard) sugs.querySelector('button')?.focus({ preventScroll: true });
    });
  });
  byId('chatre').addEventListener('click', () => open(cur.k, true));
  box.addEventListener('input', () => (sendBtn.disabled = cur.busy || !box.value.trim()));
  byId('chatf').addEventListener('submit', (e) => {
    e.preventDefault();
    if (cur.busy) return; // keep what they typed until the agent is ready
    const v = box.value;
    box.value = '';
    void ask(v, true);
  });
  byId('agwant').addEventListener('click', () => {
    const b = BOTS[cur.k];
    openBrief('AI Agents', `I tried the "${b.label}" demo and I'd like something similar: ${b.brief}.\n\nTools we use:\nChats per month:`);
  });
  open('shop');
}
