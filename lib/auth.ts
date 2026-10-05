import crypto from 'crypto';

const ADMIN_SECRET = process.env.ADMIN_SECRET || '';
const ADMIN_PIN = process.env.ADMIN_PIN || '';

/**
 * Verifikasi PIN admin terhadap environment variable (server-side).
 * PIN tidak lagi hardcoded di client.
 */
export function verifyPin(pin: string): boolean {
  if (!ADMIN_PIN) {
    throw new Error('ADMIN_PIN belum diset di environment variables.');
  }
  return pin === ADMIN_PIN;
}

/**
 * Generate token stateless berbasis HMAC.
 * Token berisi timestamp dan ditandatangani dengan ADMIN_SECRET.
 * Berlaku 24 jam.
 */
export function generateToken(): string {
  const secret = ADMIN_SECRET || 'fallback-change-me';
  const payload = Buffer.from(JSON.stringify({ ts: Date.now() })).toString('base64url');
  const hmac = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${hmac}`;
}

/**
 * Verifikasi token admin.
 * Mengecek keabsahan HMAC dan masa berlaku (24 jam).
 */
export function verifyToken(token: string): boolean {
  try {
    const dotIndex = token.lastIndexOf('.');
    if (dotIndex === -1) return false;

    const payload = token.substring(0, dotIndex);
    const hmac = token.substring(dotIndex + 1);

    const secret = ADMIN_SECRET || 'fallback-change-me';
    const expectedHmac = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    // Constant-time comparison untuk mencegah timing attack
    if (hmac.length !== expectedHmac.length) return false;
    if (!crypto.timingSafeEqual(Buffer.from(hmac, 'utf-8'), Buffer.from(expectedHmac, 'utf-8'))) {
      return false;
    }

    // Cek masa berlaku (24 jam)
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (Date.now() - data.ts > 24 * 60 * 60 * 1000) return false;

    return true;
  } catch {
    return false;
  }
}

/**
 * Extract Bearer token dari header Authorization pada request.
 */
export function extractTokenFromRequest(request: Request): string | null {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  return authHeader.substring(7);
}

/**
 * Middleware helper: verifikasi request memiliki token admin yang valid.
 * Return true jika terautentikasi.
 */
export function isAdminRequest(request: Request): boolean {
  const token = extractTokenFromRequest(request);
  if (!token) return false;
  return verifyToken(token);
}
