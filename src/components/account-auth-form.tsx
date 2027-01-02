'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Fish, LoaderCircle, LockKeyhole, PackageCheck, ShieldCheck } from 'lucide-react';

export function AccountAuthForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setIdentifier('');
    setPassword('');
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.message || 'Unable to complete this request. Please try again.');

      router.replace(result.redirectTo || '/admin');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to complete this request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section auth-page">
      <div className="wrap auth-page-wrap">
        <div className="auth-panel">
          <aside className="auth-story">
            <div className="auth-story-brand">
              <Image src="/logo-220.png" alt="" width={58} height={58} />
              <div><strong>Sudar Oli</strong><span>Dry Sea Foods</span></div>
            </div>
            <p className="auth-story-kicker">Welcome to the coast</p>
            <h2>Good things begin with a good catch.</h2>
            <p className="auth-story-copy">Sign in to manage Sudar Oli products, stock, and customer enquiries.</p>
            <div className="auth-story-points">
              <p><ShieldCheck aria-hidden="true" /> Secure account access</p>
              <p><Fish aria-hidden="true" /> Traditional coastal karuvadu</p>
              <p><PackageCheck aria-hidden="true" /> Shop operations</p>
            </div>
            <span className="auth-story-wave" aria-hidden="true" />
          </aside>
          <div className="auth-form-panel">
            <div className="auth-heading">
              <span className="commerce-page-icon"><ShieldCheck aria-hidden="true" /></span>
              <div>
                <p className="commerce-page-kicker">Shop administration</p>
                <h1>Admin sign in</h1>
              </div>
            </div>
            <p className="auth-intro">Administrator access only. Enter the authorized phone number and password; no customer credentials or saved sign-in data are used.</p>

            <form onSubmit={submit} autoComplete="off" className="bulk-form auth-form">
              <label className="auth-field">
                Administrator phone number
                <span className="auth-input-wrap">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    name="admin-login-phone"
                    type="tel"
                    inputMode="tel"
                    value={identifier}
                    maxLength={20}
                    required
                    autoComplete="off"
                    onChange={(event) => setIdentifier(event.target.value)}
                  />
                </span>
              </label>
              <label className="auth-field">
                Administrator password
                <span className="auth-input-wrap">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    name="admin-login-password"
                    type="password"
                    value={password}
                    maxLength={128}
                    required
                    autoComplete="off"
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </span>
              </label>

              <button className="btn btn-primary btn-block auth-submit" type="submit" disabled={busy}>
                {busy ? <LoaderCircle aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                {busy ? 'Please wait…' : 'Sign in to admin'}
              </button>
            </form>

            {message && (
              <p role="status" aria-live="polite" className="auth-message is-error">
                {message}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
