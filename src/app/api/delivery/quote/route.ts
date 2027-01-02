import { NextResponse } from 'next/server';
import { calculateFishDeliveryFee } from '@/lib/delivery-fee';

export const runtime = 'nodejs';

const SHOP_ADDRESS = '35CP+QW Nerkundram, Chennai, Tamil Nadu';
const SHOP_ADDRESS_FALLBACK = 'Nerkundram, Chennai, Tamil Nadu';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OSRM_URL = 'https://router.project-osrm.org/route/v1/driving';

type Coordinates = { lat: number; lng: number };

async function geocode(query: string): Promise<Coordinates | null> {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('countrycodes', 'in');

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'SudarOliSeafoods/1.0 (delivery quote)',
      Accept: 'application/json',
    },
    cache: 'no-store',
  });
  if (!response.ok) return null;

  const rows = await response.json() as Array<{ lat?: unknown; lon?: unknown }>;
  const lat = Number(rows[0]?.lat);
  const lng = Number(rows[0]?.lon);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

async function roadDistanceKm(from: Coordinates, to: Coordinates) {
  const url = `${OSRM_URL}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false&alternatives=false&steps=false`;
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (!response.ok) throw new Error('OSRM request failed');

  const data = await response.json() as { code?: string; routes?: Array<{ distance?: unknown }> };
  const distanceMeters = Number(data.routes?.[0]?.distance);
  if (data.code !== 'Ok' || !Number.isFinite(distanceMeters)) throw new Error('Route not found');
  return Number((distanceMeters / 1000).toFixed(2));
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const place = typeof body?.place === 'string' ? body.place.trim().slice(0, 160) : '';
  const orderAmount = Number(body?.orderAmount);
  const weightKg = Number(body?.weightKg);

  if (!place || !Number.isSafeInteger(orderAmount) || orderAmount < 0 ||
      !Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 1000) {
    return NextResponse.json({ ok: false, message: 'Enter a delivery address/pincode and valid order details.' }, { status: 400 });
  }

  try {
    const customerQuery = /^\d{6}$/.test(place) ? `${place}, Chennai, Tamil Nadu` : place;
    const [shop, shopFallback, customer] = await Promise.all([
      geocode(SHOP_ADDRESS),
      geocode(SHOP_ADDRESS_FALLBACK),
      geocode(customerQuery),
    ]);
    const resolvedShop = shop ?? shopFallback;
    if (!resolvedShop || !customer) {
      return NextResponse.json({ ok: false, message: 'We could not locate this address. Please share your phone number for delivery confirmation.' }, { status: 422 });
    }

    let distanceKm: number;
    try {
      distanceKm = await roadDistanceKm(resolvedShop, customer);
    } catch {
      const earthRadiusKm = 6371;
      const toRadians = (degrees: number) => degrees * Math.PI / 180;
      const latDistance = toRadians(customer.lat - resolvedShop.lat);
      const lngDistance = toRadians(customer.lng - resolvedShop.lng);
      const a = Math.sin(latDistance / 2) ** 2 +
        Math.cos(toRadians(resolvedShop.lat)) * Math.cos(toRadians(customer.lat)) *
        Math.sin(lngDistance / 2) ** 2;
      distanceKm = Number((earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.25).toFixed(2));
    }

    const now = new Date();
    const isSundayMorningPeak = now.getDay() === 0 && now.getHours() >= 6 && now.getHours() < 12;
    const quote = calculateFishDeliveryFee({
      distanceKm,
      orderAmount,
      weightKg,
      isSundayMorningPeak,
      isRaining: false,
    });

    return NextResponse.json({ ok: true, quote });
  } catch (error) {
    console.error('Delivery quote failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ ok: false, message: 'Delivery could not be calculated. Please share your phone number for confirmation.' }, { status: 503 });
  }
}
