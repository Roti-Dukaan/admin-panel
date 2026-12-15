import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { isSuperAdminRoute } from '@/lib/rbac/super-admin-routes'
import { hasAdminSessionCookie } from '@/lib/auth/session-cookie'

const BRANCH_PATHS = ['/branch/dashboard', '/branch/orders', '/branch/counter', '/branch/kitchen', '/branch/subscription-dispatch', '/branch/production', '/branch/menu', '/branch/recipes', '/branch/inventory', '/branch/stock', '/branch/finance', '/branch/vendors', '/branch/payouts', '/branch/delivery', '/branch/dispatch', '/branch/delivery-partners', '/branch/delivery-boys', '/branch/customers', '/branch/team', '/branch/reports', '/branch/profile', '/branch/support', '/branch/settings']
const DELIVERY_BOY_PATHS = ['/delivery']

const PUBLIC_PATHS = ['/login', '/invitations']

function isPublicPath(pathname: string): boolean {
  if (pathname === '/') return true
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

function getWorkspaceFromRole(role: string | null): 'SUPER_ADMIN' | 'BRANCH_MANAGER' | 'DELIVERY_BOY' | null {
  if (role === 'BRANCH_MANAGER') return 'BRANCH_MANAGER'
  if (role === 'DELIVERY_BOY') return 'DELIVERY_BOY'
  if (
    role === 'SUPER_ADMIN' ||
    role === 'OWNER' ||
    role === 'ADMIN' ||
    role === 'FINANCE'
  ) {
    return 'SUPER_ADMIN'
  }
  return null
}

function getRoleFromCookie(request: NextRequest): string | null {
  return request.cookies.get('user-role')?.value || null
}

function getWorkspaceFromCookie(request: NextRequest): 'SUPER_ADMIN' | 'BRANCH_MANAGER' | 'DELIVERY_BOY' | null {
  const workspace = request.cookies.get('workspace')?.value
  if (workspace === 'SUPER_ADMIN' || workspace === 'BRANCH_MANAGER' || workspace === 'DELIVERY_BOY') {
    return workspace
  }
  const role = getRoleFromCookie(request)
  return getWorkspaceFromRole(role)
}

function redirectToLogin(request: NextRequest, pathname: string) {
  const login = new URL('/login', request.url)
  if (pathname && pathname !== '/') {
    login.searchParams.set('next', pathname)
  }
  const res = NextResponse.redirect(login)
  res.cookies.set('workspace', '', { path: '/', maxAge: 0 })
  res.cookies.set('user-role', '', { path: '/', maxAge: 0 })
  res.cookies.set('branch-id', '', { path: '/', maxAge: 0 })
  res.cookies.set('rd-admin-session', '', { path: '/', maxAge: 0 })
  return res
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (isPublicPath(pathname)) {
    return NextResponse.next()
  }

  const cookieHeader = request.headers.get('cookie')
  if (!hasAdminSessionCookie(cookieHeader)) {
    return redirectToLogin(request, pathname)
  }

  const workspace = getWorkspaceFromCookie(request)
  const role = getRoleFromCookie(request)

  if (!workspace) {
    return redirectToLogin(request, pathname)
  }

  const isSuperAdminPath = isSuperAdminRoute(pathname)
  const isBranchRoute = BRANCH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(path + '/')
  )
  const isDeliveryBoyRoute = DELIVERY_BOY_PATHS.some(
    (path) => pathname === path || pathname.startsWith(path + '/')
  )

  if (isDeliveryBoyRoute) {
    if (workspace === 'DELIVERY_BOY' || role === 'BRANCH_MANAGER') {
      return NextResponse.next()
    }
    if (role === 'SUPER_ADMIN' || role === 'OWNER' || role === 'ADMIN' || role === 'FINANCE') {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return redirectToLogin(request, pathname)
  }

  if (isSuperAdminPath) {
    if (workspace !== 'SUPER_ADMIN') {
      if (workspace === 'BRANCH_MANAGER' || role === 'BRANCH_MANAGER') {
        return NextResponse.redirect(new URL('/branch/dashboard', request.url))
      }
      if (workspace === 'DELIVERY_BOY' || role === 'DELIVERY_BOY') {
        return NextResponse.redirect(new URL('/delivery', request.url))
      }
      return redirectToLogin(request, pathname)
    }
  }

  if (isBranchRoute) {
    if (workspace !== 'BRANCH_MANAGER') {
      if (workspace === 'DELIVERY_BOY' || role === 'DELIVERY_BOY') {
        return NextResponse.redirect(new URL('/delivery', request.url))
      }
      if (
        workspace === 'SUPER_ADMIN' ||
        role === 'SUPER_ADMIN' ||
        role === 'OWNER' ||
        role === 'ADMIN' ||
        role === 'FINANCE'
      ) {
        return NextResponse.redirect(new URL('/dashboard', request.url))
      }
      return redirectToLogin(request, pathname)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
}