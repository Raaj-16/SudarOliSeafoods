import { getTrustedClientIp } from '@/lib/client-ip';
import { isAuthRateLimited, recordAuthAttempt } from '@/lib/auth-throttle';

export async function consumeClientIpRateLimit(
  request: Request,
  scope: string,
  maximumAttempts: number,
  windowMinutes: number,
) {
  const clientIp = getTrustedClientIp(request) ?? 'unknown';
  const key = `ip:${scope}:${clientIp}`;
  await recordAuthAttempt(key);
  return isAuthRateLimited(key, maximumAttempts, windowMinutes);
}
