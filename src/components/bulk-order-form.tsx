'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/lib/store-data';
import { ArrowRight, CheckCircle2, MessageCircle, PackageCheck } from 'lucide-react';
import { whatsappLink } from '@/lib/whatsapp-enquiry';

type SelectedFish = { id: string; quantityKg: number };

export function BulkOrderForm({ products, whatsappNumber }: { products: Product[]; whatsappNumber: string }) {
  const choices = products.filter((product) => product.category === 'Raw');
  const [selected, setSelected] = useState<SelectedFish[]>([]);
  const [name, setName] = useState('');
  const [business, setBusiness] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackTone, setFeedbackTone] = useState<'success' | 'error' | ''>('');
  const [waLink, setWaLink] = useState('');
  const selectedLabel = useMemo(
    () => selected.length ? `${selected.length} fish selected` : 'No fish selected yet',
    [selected.length],
  );

  function toggleFish(productId: string) {
    setSelected((items) => items.some((item) => item.id === productId)
      ? items.filter((item) => item.id !== productId)
      : [...items, { id: productId, quantityKg: 2 }]);
  }

  function changeQuantity(productId: string, delta: number) {
    setSelected((items) => items.map((item) => item.id === productId
      ? { ...item, quantityKg: Math.max(2, item.quantityKg + delta) }
      : item));
  }

  async function submitInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback('');
    setFeedbackTone('');
    setWaLink('');
    if (!selected.length) {
      setFeedback('Select at least one available fish type to request a bulk quote.');
      setFeedbackTone('error');
      return;
    }

    setSubmitting(true);
    const lines = selected.map((item) => `• ${choices.find((choice) => choice.id === item.id)?.name ?? item.id} — ${item.quantityKg} kg`);
    const message = [
      'Hi Sudar Oli, I would like a bulk quote:',
      '',
      ...lines,
      '',
      `Name: ${name}`,
      business ? `Business: ${business}` : '',
      `Phone: ${phone}`,
      location ? `Delivery: ${location}` : '',
      notes ? `Notes: ${notes}` : '',
    ].filter((row, index, all) => row !== '' || (index > 0 && all[index - 1] !== '')).join('\n');

    let saved = false;
    let saveError = '';
    try {
      const response = await fetch('/api/storefront/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'bulk',
          customer: { name, business, phone, email, location },
          notes,
          items: selected.map((item) => ({ productId: item.id, quantityKg: item.quantityKg })),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) {
        throw new Error(result?.message || 'The shop could not save a copy of this request.');
      }
      saved = true;
    } catch (error) {
      console.error(
        'Bulk request could not be saved before opening WhatsApp:',
        error instanceof Error ? error.message : 'unknown error',
      );
      saveError = error instanceof Error ? error.message : 'The shop could not save a copy of this request.';
    }

    const link = whatsappLink(whatsappNumber, message);
    if (!link) {
      setFeedback(saved
        ? 'Your request was saved for the shop, but WhatsApp is not configured. Please call the shop to confirm it.'
        : `${saveError} WhatsApp is not configured either; please call the shop instead.`);
      setFeedbackTone(saved ? 'success' : 'error');
    } else {
      setWaLink(link);
      window.open(link, '_blank', 'noopener');
      setFeedback(saved
        ? 'Your request was saved. WhatsApp is opening so you can send it and confirm the details.'
        : `WhatsApp is opening, but ${saveError.toLowerCase()} Please send the message there and ask the shop to confirm.`);
      setFeedbackTone(saved ? 'success' : 'error');
      setSelected([]);
      setNotes('');
    }
    setSubmitting(false);
  }

  return (
    <div className="bulk-layout">
      <form className="bulk-form bulk-order-form" onSubmit={submitInquiry}>
        <div className="bulk-form-heading">
          <div>
            <p className="contact-kicker">Your request</p>
            <h2>Build a bulk enquiry</h2>
          </div>
          <span className="bulk-form-heading-icon"><MessageCircle size={20} aria-hidden="true" /></span>
        </div>
        <p className="bulk-form-intro">Select the fish and estimated quantity. We&apos;ll confirm the batch and quote before you order.</p>

        <div className="bulk-product-picker">
          <div className="bulk-label-row">
            <div className="label">Choose fish</div>
            <span>{choices.filter((product) => product.stock > 0).length} available</span>
          </div>
          {choices.length > 0 ? (
            <div className="bulk-grid">
              {choices.map((product) => {
                const isSelected = selected.some((item) => item.id === product.id);
                const unavailable = product.stock <= 0;
                return (
                  <button
                    type="button"
                    key={product.id}
                    className={`bulk-product${isSelected ? ' active' : ''}${unavailable ? ' unavailable' : ''}`}
                    onClick={() => toggleFish(product.id)}
                    aria-pressed={isSelected}
                    disabled={unavailable}
                  >
                    <span className="bulk-product-ico">
                      {product.image
                        ? <Image src={product.image} alt="" width={52} height={52} />
                        : <span aria-hidden="true">{product.name.slice(0, 1)}</span>}
                    </span>
                    <span className="bulk-product-name">{product.name}</span>
                    {unavailable
                      ? <span className="bulk-product-status">Unavailable</span>
                      : <span className="bulk-product-status"><CheckCircle2 size={13} aria-hidden="true" /> Available</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="bulk-no-products">
              <PackageCheck size={22} aria-hidden="true" />
              <p>Bulk fish options are being updated. Contact the shop and we&apos;ll help you directly.</p>
              <Link href="/contact">Contact the shop <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
          )}
        </div>

        <div className="bulk-qty-block">
          <div className="bulk-label-row">
            <div className="label">Estimated quantities</div>
            <span>2 kg steps</span>
          </div>
          <div className="bulk-selected">{selectedLabel}</div>
          {selected.length > 0 && <div className="bulk-qty-list">
            {selected.map((item) => {
              const product = choices.find((choice) => choice.id === item.id);
              if (!product) return null;
              return <div key={item.id} className="bulk-qty-item">
                <div className="bulk-qty-name">{product.name}</div>
                <div className="stepper bulk-stepper">
                  <button type="button" aria-label={`Decrease quantity for ${product.name}`} onClick={() => changeQuantity(item.id, -2)}>−</button>
                  <div className="val">{item.quantityKg} kg</div>
                  <button type="button" aria-label={`Increase quantity for ${product.name}`} onClick={() => changeQuantity(item.id, 2)}>+</button>
                </div>
              </div>;
            })}
          </div>}
        </div>

        <div className="bulk-form-fields">
          <label>Name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" required /></label>
          <label>Business / restaurant<input autoComplete="organization" value={business} onChange={(event) => setBusiness(event.target.value)} placeholder="Hotel, canteen or store" /></label>
          <label>Contact number<input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Your phone number" minLength={10} maxLength={18} required /></label>
          <label>Email for account history <span className="bulk-optional">(optional)</span><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" maxLength={254} /></label>
          <label className="bulk-field-wide">Delivery location<input autoComplete="address-level2" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="City or delivery pincode" /></label>
          <label className="bulk-field-wide">Notes<textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Preferred dates, packing needs or other requests" /></label>
        </div>
        <p className="bulk-history-note">
          Requests sent while signed in are linked to your account. If you&apos;re a guest,
          use the email already verified on your account to find this request in your history later.
        </p>
        {feedback && <p className={`bulk-feedback${feedbackTone ? ` is-${feedbackTone}` : ''}`} role="status" aria-live="polite">{feedback}</p>}
        {waLink && <a className="btn btn-outline btn-block wa-btn" href={waLink} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden="true" /> Open WhatsApp</a>}
        <button type="submit" className="btn btn-primary btn-block bulk-submit" disabled={submitting || choices.every((product) => product.stock <= 0)}>
          {submitting ? 'Preparing your request…' : 'Request a quote on WhatsApp'}
          {!submitting && <ArrowRight size={17} aria-hidden="true" />}
        </button>
        <p className="bulk-payment-note">No online payment is taken. The shop will confirm your order and payment directly.</p>
      </form>

      <aside className="bulk-side">
        <div className="bulk-side-heading">
          <span className="bulk-side-icon"><PackageCheck size={20} aria-hidden="true" /></span>
          <div><p className="contact-kicker">Why buy direct?</p><h2>From our batch to your business</h2></div>
        </div>
        <ul>
          <li><CheckCircle2 size={17} aria-hidden="true" /> Freshly landed and carefully dried batches</li>
          <li><CheckCircle2 size={17} aria-hidden="true" /> Quantities planned around your business needs</li>
          <li><CheckCircle2 size={17} aria-hidden="true" /> Clear pricing and delivery confirmed before payment</li>
          <li><CheckCircle2 size={17} aria-hidden="true" /> Direct follow-up with the shop on WhatsApp</li>
        </ul>
        <div className="bulk-callout">
          <strong>Want to discuss before sending?</strong>
          <p>Our team can help you choose a fish and estimate the quantity.</p>
          <Link href="/contact">Talk to the shop <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </aside>
    </div>
  );
}
