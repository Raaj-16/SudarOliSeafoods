import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json(
    { ok: false, message: 'Google sign-in is temporarily disabled.' },
    { status: 410 },
  );
}
