// Content-Security-Policy for every page, built per request with a fresh nonce
// (proxy.ts). Next.js reads the nonce from the request's CSP header and stamps it
// on its own scripts. 'strict-dynamic' lets those nonce'd scripts load the
// bundle's chunks; nothing else can run: no inline script, no eval in production,
// no third-party origin. style-src keeps 'unsafe-inline' (and no nonce, which would
// disable it) because the site renders data-driven style="" attributes; styles
// cannot execute code.
export function buildCsp(nonce: string, isDev: boolean): string {
  return [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob:",
    `connect-src 'self'${isDev ? ' ws:' : ''}`,
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
}
