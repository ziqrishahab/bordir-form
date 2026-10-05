import { NextResponse } from 'next/server';
import { verifyPin, generateToken } from '@/lib/auth';

/**
 * POST /api/auth
 * Verifikasi PIN admin dan return token sesi.
 */
export async function POST(request: Request) {
  try {
    const { pin } = await request.json();

    if (!pin || typeof pin !== 'string') {
      return NextResponse.json({ error: 'PIN wajib diisi.' }, { status: 400 });
    }

    if (!verifyPin(pin)) {
      return NextResponse.json({ error: 'PIN Salah!' }, { status: 401 });
    }

    const token = generateToken();
    return NextResponse.json({ success: true, token });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
