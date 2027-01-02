'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, LoaderCircle, MessageCircle, ShoppingBag, ShoppingCart, Trash2 } from 'lucide-react';
import { formatPrice } from '@/lib/store-data';
import { getCartSnapshot, getServerCartSnapshot, MAX_PER_LINE, parseCartSnapshot, subscribeCart, writeCart, type CartItem } from '@/lib/cart-store';
import { buildEnquiryMessage, whatsappLink } from '@/lib/whatsapp-enquiry';

type LiveStock = Record<string, { name: string; image: string; variants: Record<string, { stock: number; price: number }> }>;
type DeliveryQuote = {
  serviceable: boolean;
  distanceKm: number;
  discountApplied: number;
  finalDeliveryFee: number;
  message?: string;
};
const lineKey = (item: Pick<CartItem, 'productId' | 'variant'>) => `${item.productId}::${item.variant}`;

function variantWeightKg(label: string) {
  const match = label.match(/([\d.]+)\s*(kg|g|gm|gms)/i);
  if (!match) return 1;
  const value = Number(match[1]);
  if (!Number.isFinite(value)) return 1;
  return match[2].toLowerCase().startsWith('k') ? value : value / 1000;
}

export function CartContent() {
  const loaded = useSyncExternalStore(() => () => {}, () => true, () => false);
  const cartSnapshot = useSyncExternalStore(subscribeCart, getCartSnapshot, getServerCartSnapshot);
  const items = useMemo(() => parseCartSnapshot(cartSnapshot), [cartSnapshot]);
  const [live, setLive] = useState<LiveStock | null>(null);
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [place, setPlace] = useState('');
  const [deliveryQuote, setDeliveryQuote] = useState<DeliveryQuote | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  // Refresh prices and stock from the shop so the customer never sees stale numbers.
  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/catalog', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.ok || !Array.isArray(result.products)) throw new Error('Catalog unavailable.');
        return result as {
          products: Array<{
            slug: string;
            name: string;
            image: string;
            variants: Array<{ label: string; stock: number; price: number }>;
          }>;
          whatsappNumber?: string;
        };
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        setWhatsappNumber(typeof result.whatsappNumber === 'string' ? result.whatsappNumber : '');
        const next: LiveStock = {};
        for (const product of result.products) {
          next[product.slug] = {
            name: product.name,
            image: product.image,
            variants: Object.fromEntries(product.variants.map((variant) => [variant.label, { stock: variant.stock, price: variant.price }])),
          };
        }
        setLive(next);
        setCatalogStatus('ready');
      })
      .catch(() => { if (!controller.signal.aborted) setCatalogStatus('error'); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (catalogStatus !== 'ready' || !live) return;

    let changed = false;
    const syncedItems = items.map((item) => {
      const product = live[item.productId];
      const variant = product?.variants[item.variant];
      if (!product || !variant) return item;

      const quantity = variant.stock > 0
        ? Math.max(1, Math.min(Math.floor(item.quantity), variant.stock, MAX_PER_LINE))
        : item.quantity;
      const synced = { ...item, name: product.name, image: product.image, price: variant.price, quantity };
      if (synced.name !== item.name || synced.image !== item.image || synced.price !== item.price || synced.quantity !== item.quantity) changed = true;
      return synced;
    });

    if (changed) writeCart(syncedItems);
  }, [catalogStatus, items, live]);

  function persist(nextItems: CartItem[]) {
    writeCart(nextItems);
  }

  const lines = useMemo(() => items.map((item) => {
    const product = live?.[item.productId];
    const info = product?.variants[item.variant];
    const unavailable = catalogStatus === 'ready' && (!info || info.stock <= 0);
    const maxQty = info ? Math.min(info.stock, MAX_PER_LINE) : MAX_PER_LINE;
    const price = info ? info.price : item.price;
    const quantity = info && !unavailable ? Math.min(item.quantity, maxQty) : item.quantity;
    return { item, price, quantity, maxQty, unavailable, shortBy: quantity < item.quantity, name: product?.name ?? item.name, image: product?.image ?? item.image };
  }), [catalogStatus, items, live]);

  const orderable = catalogStatus === 'ready' ? lines.filter((line) => !line.unavailable) : [];
  const subtotal = orderable.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const orderWeightKg = orderable.reduce((sum, line) => sum + variantWeightKg(line.item.variant) * line.quantity, 0);

  useEffect(() => {
    if (!place.trim() || subtotal <= 0 || orderWeightKg <= 0) {
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      setDeliveryStatus('loading');
      void fetch('/api/delivery/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ place: place.trim(), orderAmount: subtotal, weightKg: orderWeightKg }),
        signal: controller.signal,
      })
        .then(async (response) => {
          const result = await response.json().catch(() => null);
          if (!response.ok || !result?.ok || !result.quote) throw new Error(result?.message || 'Delivery unavailable.');
          return result.quote as DeliveryQuote;
        })
        .then((quote) => {
          if (controller.signal.aborted) return;
          setDeliveryQuote(quote);
          setDeliveryStatus('ready');
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setDeliveryQuote(null);
          setDeliveryStatus('error');
          console.error('Delivery quote failed:', error instanceof Error ? error.message : 'unknown error');
        });
    }, 500);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [orderWeightKg, place, subtotal]);

  const message = buildEnquiryMessage(
    orderable.map((line) => ({ name: line.name, variant: line.item.variant, quantity: line.quantity, price: line.price })),
    {
      name: customerName.trim(),
      phone: customerPhone.trim(),
      place: place.trim(),
      deliveryFee: deliveryStatus === 'ready' && deliveryQuote?.serviceable ? deliveryQuote.finalDeliveryFee : null,
    },
  );
  const link = orderable.length ? whatsappLink(whatsappNumber, message) : '';

  function logEnquiry() {
    // Fire and forget — opening WhatsApp must never wait on this.
    void fetch('/api/storefront/enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: customerName.trim() || undefined,
        place: place.trim() || undefined,
        items: orderable.map((line) => ({ productId: line.item.productId, variant: line.item.variant, quantity: line.quantity })),
      }),
      keepalive: true,
    }).then((response) => {
      if (!response.ok) console.error(`WhatsApp enquiry logging failed with status ${response.status}.`);
    }).catch((error: unknown) => {
      console.error('WhatsApp enquiry logging request failed:', error instanceof Error ? error.message : 'unknown error');
    });
  }

  function setQuantity(index: number, quantity: number) {
    if (quantity <= 0) return persist(items.filter((_, itemIndex) => itemIndex !== index));
    const item = items[index];
    const stock = live?.[item.productId]?.variants[item.variant]?.stock;
    const limit = stock === undefined ? MAX_PER_LINE : Math.min(stock, MAX_PER_LINE);
    if (limit > 0) persist(items.map((entry, itemIndex) => itemIndex === index ? { ...entry, quantity: Math.min(quantity, limit) } : entry));
  }

  return (
    <section className="section commerce-page">
      <div className="wrap commerce-page-wrap">
        <div className="commerce-page-heading">
          <div className="commerce-page-title">
            <span className="commerce-page-icon"><ShoppingCart aria-hidden="true" /></span>
            <div>
              <p className="commerce-page-kicker">Your basket</p>
              <h1>Your cart</h1>
              <p className="commerce-page-description">Send your selection on WhatsApp. We&apos;ll confirm availability and delivery before payment.</p>
            </div>
          </div>
          <Link href="/products" className="commerce-page-link"><ArrowLeft aria-hidden="true" /> Continue shopping</Link>
        </div>
        {!loaded ? (
          <div className="commerce-loading" role="status"><LoaderCircle aria-hidden="true" /> Loading your cart…</div>
        ) : items.length === 0 ? (
          <div className="commerce-empty-panel">
            <div className="commerce-empty-copy">
              <p className="commerce-empty-kicker">A good catch is a click away</p>
              <h2>Your basket is ready for something delicious.</h2>
              <p>Browse the day&apos;s dried fish and add the packs you&apos;d like to ask us about.</p>
              <Link className="commerce-primary-link" href="/products">Browse today&apos;s catch <ArrowRight aria-hidden="true" /></Link>
            </div>
            <div className="commerce-empty-art" aria-hidden="true">
              <span className="commerce-empty-art-ring" />
              <span className="commerce-empty-art-icon"><ShoppingBag /></span>
              <span className="commerce-empty-art-caption">Sourced along the Tamil Nadu coast</span>
            </div>
          </div>
        ) : (
          <div className="bulk-layout commerce-cart-layout">
            <div className="commerce-cart-lines">
              {lines.map((line, index) => (
                <article className="cart-item" key={lineKey(line.item)}>
                  <div className="ci-img">
                    {line.image
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={line.image} alt="" width={54} height={54} />
                      : <span className="empty-product-image" aria-hidden="true">{line.name.slice(0, 1)}</span>}
                  </div>
                  <div className="ci-info">
                    <div className="ci-name">{line.name}</div>
                    <div className="ci-meta">{line.item.variant} · {formatPrice(line.price)} each</div>
                    {line.unavailable && <div className="cart-warning">Sold out right now — remove it to continue, or ask us about the next batch.</div>}
                    {!line.unavailable && line.shortBy && <div className="cart-warning">Only {line.maxQty} available — quantity adjusted.</div>}
                    <div className="ci-row">
                      <div className="stepper">
                        <button type="button" aria-label={`Decrease ${line.name} quantity`} onClick={() => setQuantity(index, line.quantity - 1)}>−</button>
                        <div className="val">{line.quantity}</div>
                        <button type="button" aria-label={`Increase ${line.name} quantity`} disabled={line.unavailable || line.quantity >= line.maxQty} onClick={() => setQuantity(index, line.quantity + 1)}>+</button>
                      </div>
                      <strong>{line.unavailable ? '—' : formatPrice(line.price * line.quantity)}</strong>
                      <button type="button" className="ci-remove" onClick={() => persist(items.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={14} aria-hidden="true" /> Remove</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <aside className="bulk-side commerce-cart-summary">
              <p className="commerce-summary-kicker"><MessageCircle size={15} aria-hidden="true" /> The easy way to order</p>
              <h2>Order on WhatsApp</h2>
              <label>Your name (optional)<input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Your name" maxLength={100} /></label>
              <label>Phone number (required for delivery confirmation)<input value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} inputMode="tel" placeholder="e.g. 98401 23456" maxLength={24} /></label>
              <label>Delivery address / pincode<input value={place} onChange={(event) => {
                setPlace(event.target.value);
                setDeliveryQuote(null);
                setDeliveryStatus('idle');
              }} placeholder="e.g. 600099 or Anna Nagar, Chennai" maxLength={160} /></label>
              {catalogStatus === 'ready'
                ? <div className="subtotal-row"><span>Items subtotal</span><b>{formatPrice(subtotal)}</b></div>
                : <p role={catalogStatus === 'error' ? 'alert' : 'status'} className="cart-warning">{catalogStatus === 'error' ? 'The current subtotal is unavailable.' : 'Checking current prices and stock…'}</p>}
              {deliveryStatus === 'loading' && <p role="status" className="cart-warning">Calculating delivery charge…</p>}
              {deliveryStatus === 'ready' && deliveryQuote?.serviceable && (
                <div className="subtotal-row"><span>Delivery charge ({deliveryQuote.distanceKm} km)</span><b>{formatPrice(deliveryQuote.finalDeliveryFee)}</b></div>
              )}
              {deliveryStatus === 'ready' && deliveryQuote && !deliveryQuote.serviceable && (
                <p role="status" className="cart-warning">{deliveryQuote.message || 'Delivery requires confirmation.'}</p>
              )}
              {deliveryStatus === 'error' && (
                <p role="status" className="cart-warning">Delivery could not be calculated. Please enter your phone number and confirm it on WhatsApp.</p>
              )}
              <p className="p" style={{ marginTop: 8 }}>Delivery charge is calculated from the address/pincode. If unavailable, the shop confirms it on WhatsApp before payment.</p>
              {catalogStatus === 'error' && <p role="alert" className="cart-warning">Could not check current prices and stock. Refresh the page before sending an enquiry.</p>}
              {catalogStatus === 'ready' && !whatsappNumber && <p role="status" className="cart-warning">The shop&apos;s WhatsApp number is not set yet. Add it in Admin → Store settings.</p>}
              {catalogStatus === 'loading' ? (
                <button type="button" className="btn btn-primary btn-block" disabled>Checking current prices and stock…</button>
              ) : link ? (
                <a className="btn btn-primary btn-block wa-btn" href={link} target="_blank" rel="noreferrer" onClick={logEnquiry}><MessageCircle size={16} aria-hidden="true" /> Send enquiry on WhatsApp</a>
              ) : (
                <button type="button" className="btn btn-primary btn-block" disabled>{catalogStatus === 'error' ? 'Current stock unavailable' : orderable.length === 0 ? 'Nothing available to order' : 'WhatsApp number not set'}</button>
              )}
              <button type="button" className="commerce-clear-cart" onClick={() => persist([])}><Trash2 size={14} aria-hidden="true" /> Clear cart</button>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
