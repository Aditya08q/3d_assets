import { defineConfig } from 'vite';

// Content-Security-Policy for the BUILT site. Injected only at build time so the
// dev server's HMR websocket keeps working. The build emits no inline <script>,
// so script-src is 'self' only: an injected <script> cannot run even if an esc()
// were ever missed. 'unsafe-inline' for styles is needed for style="" attributes
// the site renders from data (styles cannot execute code). Hosts must still send
// frame-ancestors/HSTS as real headers (docs/site.md §5): meta CSP cannot.
export const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

const cspMeta = () => ({
  name: 'mark-csp-meta',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
  ],
});

export default defineConfig({
  plugins: [cspMeta()],
  build: {
    target: 'es2020',
    sourcemap: false,
    // Keep every asset as a file: inlined data: scripts would need a looser CSP.
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1000, // three.js alone is ~600 kB; same total the CDN version shipped
  },
});
