'use client';

import { useState } from 'react';
import { call, message } from './call';

export default function LoginForm() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await call('POST', 'session', { password });
          location.assign('/admin');
        } catch (x) {
          setError(message(x));
          setPassword('');
          setBusy(false);
        }
      }}
    >
      <label>
        Password
        <input
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          maxLength={512}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button type="submit" className="btn hot" disabled={busy}>
        {busy ? 'Checking…' : 'Sign in'}
      </button>
      <p className="bad" role="alert">
        {error}
      </p>
    </form>
  );
}
