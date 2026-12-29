'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';

export function ContactForm() {
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFeedback('');
    setSuccess(false);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch('/api/storefront/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.get('name'), email: form.get('email'), phone: form.get('phone'), message: form.get('message') }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.message || 'Could not send your message.');
      formElement.reset();
      setFeedback('Thanks for reaching out. Your message has been received.');
      setSuccess(true);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Could not send your message.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="bulk-form contact-form" onSubmit={submit}>
      <label>Name<input name="name" autoComplete="name" maxLength={100} placeholder="Your name" required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" required /></label>
      <label>Phone<input name="phone" type="tel" autoComplete="tel" minLength={10} maxLength={18} placeholder="Your contact number" required /></label>
      <label>How can we help?<textarea name="message" rows={5} maxLength={2000} placeholder="Tell us what you would like to know..." required /></label>
      {feedback && <p className={`contact-feedback${success ? ' is-success' : ''}`} role="status" aria-live="polite">{feedback}</p>}
      <button className="btn btn-primary contact-submit" type="submit" disabled={submitting}>
        {submitting ? 'Sending message…' : 'Send message'}
        {!submitting && <ArrowRight size={17} aria-hidden="true" />}
      </button>
    </form>
  );
}
