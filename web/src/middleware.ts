import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Routes ที่ไม่ต้อง login
const PUBLIC_ROUTES = ['/login', '/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password']

// Routes ที่ต้องมีสิทธิ์เฉพาะ
const PROTECTED_ROUTES: Record<string, string[]> = {
  '/dashboard': ['admin', 'manager'],
  '/products': ['admin', 'manager'],
  '/reports': ['admin', 'manager'],
  '/settings': ['admin', 'manager', 'cashier'],
  '/pos': ['admin', 'manager', 'cashier'],
  '/pos/tables': ['admin', 'manager', 'cashier'],
  '/delivery': ['admin', 'manager', 'cashier'],
  '/kitchen': ['admin', 'manager', 'cashier'],
}

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  
  // Handle uploads - just add ngrok header and continue
  if (pathname.startsWith('/uploads/')) {
    const response = NextResponse.next()
    response.headers.set('ngrok-skip-browser-warning', 'true')
    response.headers.set('Access-Control-Allow-Origin', '*')
    return response
  }
  
  // Allow public routes without auth check
  const isPublicRoute = PUBLIC_ROUTES.some(route => pathname.startsWith(route))
  const isApiRoute = pathname.startsWith('/api/') && !PUBLIC_ROUTES.some(r => pathname.startsWith(r))
  const isOrderPage = pathname.startsWith('/order/')
  const isStaticFile = pathname.startsWith('/_next') || pathname.includes('.')
  
  // Skip middleware for static files and order pages (customer facing)
  if (isStaticFile || isOrderPage || isPublicRoute) {
    // Handle order page redirect
    const orderMatch = pathname.match(/^\/order\/([a-zA-Z0-9-]+)$/)
    if (orderMatch) {
      const tableId = orderMatch[1]
      const name = searchParams.get('name') || 'โต๊ะ'
      const url = new URL(`/api/order-page/${tableId}`, request.url)
      url.searchParams.set('name', name)
      searchParams.forEach((value, key) => {
        if (key !== 'name') url.searchParams.set(key, value)
      })
      return NextResponse.redirect(url)
    }
    
    const response = NextResponse.next()
    response.headers.set('ngrok-skip-browser-warning', 'true')
    return response
  }
  
  // Check if user is authenticated
  const accessToken = request.cookies.get('access_token')?.value
  
  // If no token and trying to access protected route, redirect to login
  if (!accessToken && !isApiRoute) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }
  
  // For API routes without token, return 401
  if (!accessToken && isApiRoute) {
    // Allow some API routes without auth (for customer-facing features)
    const allowedApiRoutes = ['/api/categories', '/api/products', '/api/tables', '/api/zones', '/api/simple-order', '/api/notifications', '/api/order-page', '/api/orders']
    if (!allowedApiRoutes.some(r => pathname.startsWith(r))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }
  
  // Clone request headers
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('ngrok-skip-browser-warning', 'true')

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  })
  
  response.headers.set('ngrok-skip-browser-warning', 'true')
  return response
}

// Apply to all routes
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
