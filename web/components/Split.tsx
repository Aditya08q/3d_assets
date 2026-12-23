// Text split into per-letter / per-word spans for the hero and statement
// animations (rendered on the server, so there is no flash of unsplit text).
import { Fragment } from 'react';

/** "We build" → <span class="ch">W</span><span class="ch">e</span> <span class="ch">b</span>… */
export function Letters({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          {[...w].map((c, j) => (
            <span key={j} className="ch">
              {c}
            </span>
          ))}
        </Fragment>
      ))}
    </>
  );
}

/** Each word in a <span class="wd">, separated by spaces. */
export function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="wd">{w}</span>
        </Fragment>
      ))}
    </>
  );
}
