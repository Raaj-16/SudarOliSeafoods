'use client';

import Link from 'next/link';
import { ArrowRight, Heart, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Product } from '@/lib/store-data';
import { ProductCard } from '@/components/product-card';
import { useFavoriteIds, writeFavoriteIds } from '@/lib/favorites-store';

export function FavoritesList() {
  const favoriteIds = useFavoriteIds();
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [catalogAttempt, setCatalogAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/catalog', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.ok || !Array.isArray(result.products)) throw new Error('The product catalog is unavailable.');
        return result.products as Product[];
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        setProducts(result);
        setCatalogStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogStatus('error');
      });
    return () => controller.abort();
  }, [catalogAttempt]);

  const favoriteProducts = products.filter((product) => favoriteIds.includes(product.id));

  return (
    <section className="section commerce-page" id="favourites-page">
      <div className="wrap commerce-page-wrap">
        <div className="commerce-page-heading">
          <div className="commerce-page-title">
            <span className="commerce-page-icon"><Heart aria-hidden="true" /></span>
            <div>
              <p className="commerce-page-kicker">Saved for later</p>
              <h1>Your favourites</h1>
              <p className="commerce-page-description">Keep the coastal favourites you want to come back to.</p>
            </div>
          </div>
          <Link className="commerce-page-link" href="/products">Explore the shop <ArrowRight aria-hidden="true" /></Link>
        </div>
        {favoriteIds.length > 0 && catalogStatus === 'loading' ? (
          <div className="commerce-loading" role="status"><RefreshCw aria-hidden="true" /> Loading your saved products…</div>
        ) : favoriteIds.length > 0 && catalogStatus === 'error' ? (
          <div className="commerce-empty-panel" role="alert">
            <div className="commerce-empty-copy">
              <p className="commerce-empty-kicker">Your list is still saved</p>
              <h2>We can&apos;t load your favourites just now.</h2>
              <p>Your saved items stay in this browser. Try again in a moment to see which ones are available.</p>
              <button className="commerce-primary-link" type="button" onClick={() => {
                setCatalogStatus('loading');
                setCatalogAttempt((attempt) => attempt + 1);
              }}>
                Try again <RefreshCw aria-hidden="true" />
              </button>
            </div>
            <div className="commerce-empty-art" aria-hidden="true">
              <span className="commerce-empty-art-ring" />
              <span className="commerce-empty-art-icon"><Heart /></span>
              <span className="commerce-empty-art-caption">Saved on this device</span>
            </div>
          </div>
        ) : favoriteProducts.length === 0 ? (
          <div className="commerce-empty-panel">
            <div className="commerce-empty-copy">
              <p className="commerce-empty-kicker">{favoriteIds.length ? 'A little break from the rack' : 'Save a catch for later'}</p>
              <h2>{favoriteIds.length ? "Those saved products aren't on the rack right now." : 'Keep your favourite catch close.'}</h2>
              <p>{favoriteIds.length ? 'Browse the current selection to see what is available today.' : 'Tap the heart on any product to build your own quick-pick list.'}</p>
              <Link className="commerce-primary-link" href="/products">Browse the shop <ArrowRight aria-hidden="true" /></Link>
            </div>
            <div className="commerce-empty-art" aria-hidden="true">
              <span className="commerce-empty-art-ring" />
              <span className="commerce-empty-art-icon"><Heart /></span>
              <span className="commerce-empty-art-caption">Saved on this device</span>
            </div>
          </div>
        ) : (
          <div className="grid commerce-favorites-grid">
            {favoriteProducts.map((product) => (
              <ProductCard key={product.id} product={product} isFavourite onToggleFavourite={(id) => writeFavoriteIds(favoriteIds.filter((item) => item !== id))} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
