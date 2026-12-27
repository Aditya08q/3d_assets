import { redirect } from 'next/navigation';
import LoginForm from '@/components/admin/LoginForm';
import { isConfigured, signedIn } from '@/lib/shop/server/session';

export default async function Login() {
  if (await signedIn()) redirect('/admin');
  return (
    <main className="gate">
      <a className="logo" href="/">
        <i />
        Mark
      </a>
      {isConfigured() ? (
        <>
          <h1>Shop admin</h1>
          <p>Sign in to add products, change prices and choose what the shop shows.</p>
          <LoginForm />
        </>
      ) : (
        <>
          <h1>Set a password first</h1>
          <p>The admin panel is switched off until it has a password. In the web folder, run:</p>
          <pre>npm run admin:password</pre>
          <p>It prints two settings. Add them to web/.env.local on your computer, or to your host’s environment settings, then restart the site.</p>
        </>
      )}
    </main>
  );
}
