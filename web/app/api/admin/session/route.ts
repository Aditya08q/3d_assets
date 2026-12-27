import { answer, body, json, problem, sameOrigin } from '@/lib/shop/server/api';
import { signIn, signOut } from '@/lib/shop/server/session';

export function POST(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from the admin panel.');
    const { password } = await body(req, 4096);
    if (typeof password !== 'string' || !password || password.length > 512) return problem(400, 'Type your password.');
    // The last address is the one our own proxy saw; earlier ones can be made up.
    const who = req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
    const r = await signIn(password, who);
    if (r === 'ok') return json({ ok: true });
    if (r === 'wrong') return problem(401, 'That password is not right.');
    if (r === 'off') return problem(503, 'The admin panel is switched off until a password is set up.');
    if (r === 'busy') return problem(429, 'Too many people are signing in. Try again in a minute.');
    const min = Math.ceil(r.waitMs / 60_000);
    return problem(429, `Too many wrong passwords. Try again in ${min} ${min === 1 ? 'minute' : 'minutes'}.`);
  });
}

export function DELETE(req: Request): Promise<Response> {
  return answer(async () => {
    if (!sameOrigin(req)) return problem(403, 'This request did not come from the admin panel.');
    await signOut();
    return json({ ok: true });
  });
}
