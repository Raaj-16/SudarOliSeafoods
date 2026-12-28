import { isIP } from 'node:net';

export function getTrustedClientIp(request: Pick<Request, 'headers'>) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (!forwardedFor) return null;

  const addresses = forwardedFor.split(',').map((address) => address.trim());
  if (addresses.length < 2) return null;

  // Google Cloud load balancers append the client address immediately before their own address.
  const clientIp = addresses[addresses.length - 2];
  return isIP(clientIp) ? clientIp.toLowerCase() : null;
}
