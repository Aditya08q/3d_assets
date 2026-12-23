// Typed DOM helpers for the behaviour modules. Nothing here writes HTML strings:
// elements are built with createElement and text goes in through textContent,
// so user input can never become markup (SECURITY.md §2.4).

/** The element with this id. Throws if the markup is missing it (a broken build). */
export function byId<T extends Element = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from the page`);
  return el as unknown as T;
}

export function qsa<T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T[] {
  return [...root.querySelectorAll<T>(sel)] as T[];
}

/** The element an event started on, if it is an Element. */
export function targetEl(e: Event): Element | null {
  return e.target instanceof Element ? e.target : null;
}

/** closest() from an event target, typed. */
export function closestFrom<T extends Element = HTMLElement>(e: Event, sel: string): T | null {
  return (targetEl(e)?.closest(sel) as T | null) ?? null;
}

export function input(id: string): HTMLInputElement {
  return byId<HTMLInputElement>(id);
}

export function children<T extends Element = HTMLElement>(el: Element): T[] {
  return [...el.children] as T[];
}

type Child = Node | string | number | null | undefined | false;
type Props = { className?: string; style?: Partial<CSSStyleDeclaration>; attrs?: Record<string, string> };

/** Build an element: h('div', { className: 'done' }, 'Thanks, ', name). Strings become text nodes. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props?.className) el.className = props.className;
  if (props?.style) Object.assign(el.style, props.style);
  if (props?.attrs) for (const [k, v] of Object.entries(props.attrs)) el.setAttribute(k, v);
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    el.append(typeof k === 'number' ? String(k) : k);
  }
  return el;
}

/** Replace all children of el with the given nodes/text. */
export function setKids(el: Element, ...kids: Child[]): void {
  el.replaceChildren(...kids.filter((k): k is Node | string | number => k !== null && k !== undefined && k !== false).map((k) => (typeof k === 'number' ? String(k) : k)));
}
