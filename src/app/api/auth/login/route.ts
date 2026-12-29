import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { clearAuthFailures, isAuthRateLimited } from '@/lib/auth-throttle';
import { createSession, getAllowedAdminPhoneNumbers, normalizePhone, safeUser } from '@/lib/auth';
import { hasDatabaseConfig, prisma } from '@/lib/prisma';
import { consumeClientIpRateLimit } from '@/lib/request-rate-limit';

export const runtime = 'nodejs';

const invalidCredentials = () => NextResponse.json({ ok: false, message: 'Invalid credentials.' }, { status: 401 });
const configuredPassword = process.env.ADMIN_PASSWORD;
const configuredPasswordHash = configuredPassword && configuredPassword.length >= 16
  ? createHash('sha256').update(configuredPassword).digest()
  : null;
const hash = (value: string) => createHash('sha256').update(value).digest();

export async function POST(request: Request) {
  if (!hasDatabaseConfig()) return NextResponse.json({ ok: false, message: 'Sign-in is temporarily unavailable.' }, { status: 503 });

  try {
    if (await consumeClientIpRateLimit(request, 'public-auth', 10, 15)) {
      return NextResponse.json({ ok: false, message: 'Too many sign-in requests. Please wait and try again.' }, { status: 429 });
    }
  } catch (error) {
    console.error('Sign-in rate limit failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ ok: false, message: 'Sign-in is temporarily unavailable.' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const identifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!identifier || !password || password.length > 128) return invalidCredentials();

  const phone = normalizePhone(identifier);
  if (!phone || !/^\+91\d{10}$/.test(phone)) return invalidCredentials();
  const normalizedIdentifier = phone;
  const allowedAdminPhones = getAllowedAdminPhoneNumbers();
  if (!allowedAdminPhones.includes(phone) || !configuredPasswordHash ||
      !timingSafeEqual(hash(password), configuredPasswordHash)) return invalidCredentials();

  try {
    if (await isAuthRateLimited(normalizedIdentifier)) {
      return NextResponse.json({ ok: false, message: 'Too many sign-in attempts. Please wait 15 minutes and try again.' }, { status: 429 });
    }

    const user = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone, name: 'Shop Administrator' },
    });
    await clearAuthFailures(normalizedIdentifier);
    await createSession(user.id);
    return NextResponse.json({
      ok: true,
      user: safeUser({ ...user, isAdmin: true }),
      redirectTo: '/admin',
    });
  } catch (error) {
    console.error('Sign-in failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ ok: false, message: 'Sign-in is temporarily unavailable.' }, { status: 503 });
  }
}
