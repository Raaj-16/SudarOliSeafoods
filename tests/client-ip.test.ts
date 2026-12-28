import assert from 'node:assert/strict';
import test from 'node:test';
import { getTrustedClientIp } from '../src/lib/client-ip';

test('uses the client address immediately before the load balancer address', () => {
  const request = new Request('https://shop.example', {
    headers: { 'x-forwarded-for': '198.51.100.100, 203.0.113.7, 192.0.2.1' },
  });

  assert.equal(getTrustedClientIp(request), '203.0.113.7');
});

test('rejects missing, incomplete, and invalid forwarded address chains', () => {
  assert.equal(getTrustedClientIp(new Request('https://shop.example')), null);
  assert.equal(getTrustedClientIp(new Request('https://shop.example', {
    headers: { 'x-forwarded-for': '203.0.113.7' },
  })), null);
  assert.equal(getTrustedClientIp(new Request('https://shop.example', {
    headers: { 'x-forwarded-for': '198.51.100.100, not-an-ip, 192.0.2.1' },
  })), null);
});
