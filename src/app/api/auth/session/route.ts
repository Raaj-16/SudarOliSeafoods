import { NextResponse } from 'next/server';
import { destroySession, getAuthenticatedUser, safeUser } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    return NextResponse.json({ ok: true, user: user?.isAdmin ? safeUser(user) : null });
  } catch (error) {
    console.error('Session lookup failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ ok: false, message: 'Session is temporarily unavailable.' }, { status: 503 });
  }
}

export async function DELETE() {
  try {
    await destroySession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Session deletion failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ ok: false, message: 'Session could not be cleared.' }, { status: 503 });
  }
}
