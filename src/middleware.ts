import { NextRequest, NextResponse } from 'next/server';
import { TOKEN_COOKIE, verifyToken } from '@/lib/auth/jwt';

const PUBLIC_API = [
  /^\/api\/health$/,
  /^\/api\/auth\/(register|login)$/,
  /^\/api\/auth\/password\/(request|reset)$/,
  /^\/api\/products(\/|$)/,
  /^\/api\/categories(\/|$)/,
  /^\/api\/chatbot\/(message|intents)$/,
];

const STAFF_API = [/^\/api\/admin(\/|$)/, /^\/api\/team(\/|$)/];

function isPublicApi(path: string) {
  return PUBLIC_API.some((re) => re.test(path));
}
function isStaffApi(path: string) {
  return STAFF_API.some((re) => re.test(path));
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ||
    req.cookies.get(TOKEN_COOKIE)?.value;
  const payload = token ? await verifyToken(token) : null;

  // --- API routes ---------------------------------------------------------
  if (pathname.startsWith('/api/')) {
    if (isPublicApi(pathname)) return NextResponse.next();
    if (!payload) {
      return NextResponse.json(
        { success: false, message: 'Authentication required', error: { code: 'UNAUTHORIZED' } },
        { status: 401 },
      );
    }
    if (isStaffApi(pathname) && payload.role !== 'ADMIN' && payload.role !== 'SUPPORT_AGENT') {
      return NextResponse.json(
        { success: false, message: 'Insufficient permissions', error: { code: 'FORBIDDEN' } },
        { status: 403 },
      );
    }
    return NextResponse.next();
  }

  // --- Admin pages --------------------------------------------------------
  if (pathname.startsWith('/admin')) {
    if (!payload || (payload.role !== 'ADMIN' && payload.role !== 'SUPPORT_AGENT')) {
      const url = new URL('/login', req.url);
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // --- Account pages ------------------------------------------------------
  if (pathname.startsWith('/account') || pathname.startsWith('/checkout')) {
    if (!payload) {
      const url = new URL('/login', req.url);
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*', '/admin/:path*', '/account/:path*', '/checkout/:path*'],
};
