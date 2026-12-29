'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Fish, Globe2, KeyRound, LoaderCircle, LockKeyhole, Mail, PackageCheck, ShieldCheck, UserRound } from 'lucide-react';

type FormMode = 'signin' | 'register' | 'forgot';

const loginMessages: Record<string, string> = {
  oauth_not_configured: 'Google sign-in is not configured. Use a configured administrator phone and password, or contact the shop owner.',
  oauth_denied: 'Google sign-in was cancelled. Please try again.',
  oauth_failed: 'Google sign-in failed. Please try again or check the provider configuration.',
  database_not_configured: 'Sign-in is temporarily unavailable because the database is not configured.',
  invalid_verification: 'This email verification link is invalid or expired. Please register again.',
};

export function AccountAuthForm({ oauthError, verified, passwordReset }: { oauthError?: string; verified?: boolean; passwordReset?: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<FormMode>('signin');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(verified ? 'Your email is verified. Sign in to continue.' : passwordReset ? 'Your password was updated. Sign in with your new password.' : '');
  const [isSuccess, setIsSuccess] = useState(Boolean(verified || passwordReset));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setIsSuccess(false);

    const endpoint = mode === 'register' ? '/api/auth/register' : mode === 'forgot' ? '/api/auth/forgot-password' : '/api/auth/login';
    const payload = mode === 'register'
      ? { name, email: identifier }
      : mode === 'forgot'
        ? { email: identifier }
        : { identifier, password };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.message || 'Unable to complete this request. Please try again.');

      setIsSuccess(true);
      setMessage(result.message || 'Request complete.');
      if (mode === 'signin') {
        router.replace(result.redirectTo || '/');
        router.refresh();
      } else if (mode === 'register') {
        setMode('signin');
        setName('');
        setIdentifier('');
        setPassword('');
      } else {
        setIdentifier('');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to complete this request. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function startGoogleSignIn() {
    setBusy(true);
    try {
      window.location.assign(new URL('/api/auth/google', window.location.origin).toString());
    } catch (error) {
      setBusy(false);
      setMessage(error instanceof Error ? error.message : 'Google sign-in could not be started.');
    }
  }

  const messageText = message || (oauthError ? loginMessages[oauthError] : '');
  const heading = mode === 'signin' ? 'Sign in' : mode === 'register' ? 'Create your account' : 'Reset your password';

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
            <p className="auth-story-copy">Sign in to keep your account close and stay connected with the Sudar Oli shop.</p>
            <div className="auth-story-points">
              <p><ShieldCheck aria-hidden="true" /> Secure account access</p>
              <p><Fish aria-hidden="true" /> Traditional coastal karuvadu</p>
              <p><PackageCheck aria-hidden="true" /> Personal shop enquiries</p>
            </div>
            <span className="auth-story-wave" aria-hidden="true" />
          </aside>
          <div className="auth-form-panel">
            <div className="auth-heading">
              <span className="commerce-page-icon">{mode === 'signin' ? <ShieldCheck aria-hidden="true" /> : mode === 'register' ? <UserRound aria-hidden="true" /> : <KeyRound aria-hidden="true" />}</span>
              <div>
                <p className="commerce-page-kicker">Sudar Oli account</p>
                <h1>{heading}</h1>
              </div>
            </div>
            <p className="auth-intro">
              {mode === 'signin'
                ? 'Shop administrators can use an approved Google account or configured phone and password. Customer email accounts must be verified before signing in.'
                : mode === 'register'
                  ? 'Enter your email and name. We will send a verification link where you can choose your password.'
                  : 'Enter your account email and we will send a password reset link if an account exists.'}
            </p>

            <form onSubmit={submit} autoComplete="off" className="bulk-form auth-form">
              {mode === 'register' && (
                <label className="auth-field">
                  Name
                  <span className="auth-input-wrap">
                    <UserRound aria-hidden="true" />
                    <input name="account-name" type="text" value={name} maxLength={100} required autoComplete="off" onChange={(event) => setName(event.target.value)} />
                  </span>
                </label>
              )}
              <label className="auth-field">
                {mode === 'signin' ? 'Phone number or customer email' : 'Email'}
                <span className="auth-input-wrap">
                  <Mail aria-hidden="true" />
                  <input
                    name="account-identifier"
                    type="text"
                    inputMode={mode === 'signin' ? 'text' : 'email'}
                    value={identifier}
                    maxLength={254}
                    required
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => setIdentifier(event.target.value)}
                  />
                </span>
              </label>
              {mode === 'signin' && (
                <label className="auth-field">
                  Password
                  <span className="auth-input-wrap">
                    <LockKeyhole aria-hidden="true" />
                    <input
                      name="account-password"
                      type="password"
                      value={password}
                      maxLength={128}
                      required
                      autoComplete="current-password"
                      onChange={(event) => setPassword(event.target.value)}
                    />
                  </span>
                </label>
              )}

              <button className="btn btn-primary btn-block auth-submit" type="submit" disabled={busy}>
                {busy ? <LoaderCircle aria-hidden="true" /> : mode === 'signin' ? <ArrowRight aria-hidden="true" /> : <Mail aria-hidden="true" />}
                {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'register' ? 'Create account' : 'Send reset link'}
              </button>
            </form>

            <div className="auth-mode-actions">
              {mode === 'signin' && (
                <>
                  <button type="button" className="auth-text-button" onClick={() => { setMode('register'); setMessage(''); }}><UserRound aria-hidden="true" /> Create customer account</button>
                  <button type="button" className="auth-text-button" onClick={() => { setMode('forgot'); setMessage(''); }}><KeyRound aria-hidden="true" /> Forgot password?</button>
                </>
              )}
              {mode !== 'signin' && <button type="button" className="auth-text-button" onClick={() => { setMode('signin'); setMessage(''); }}><ArrowRight aria-hidden="true" /> Back to sign in</button>}
            </div>

            {mode === 'signin' && (
              <div className="auth-google-section">
                <div className="auth-divider"><span>or continue with</span></div>
                <button className="auth-google-button" type="button" disabled={busy} onClick={startGoogleSignIn}>
                  <Globe2 aria-hidden="true" /> Continue with Google
                </button>
              </div>
            )}

            {messageText && (
              <p role="status" aria-live="polite" className={`auth-message${isSuccess ? ' is-success' : ' is-error'}`}>
                {messageText}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
