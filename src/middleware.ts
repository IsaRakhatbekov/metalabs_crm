import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const SESSION_COOKIE = 'ml_session'

const PUBLIC_PATHS = ['/login', '/register', '/portfolio']

const ROLE_PREFIXES = [
	'/director',
	'/manager',
	'/mentor',
	'/support',
	'/student',
] as const

export function middleware(request: NextRequest) {
	const { pathname } = request.nextUrl
	const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value)
	const isPublic = PUBLIC_PATHS.some(
		path => pathname === path || pathname.startsWith(`${path}/`),
	)
	const isCabinet = ROLE_PREFIXES.some(
		prefix => pathname === prefix || pathname.startsWith(`${prefix}/`),
	)

	if (isPublic) {
		if (hasSession && (pathname === '/login' || pathname === '/register')) {
			return NextResponse.redirect(new URL('/', request.url))
		}
		return NextResponse.next()
	}

	if (isCabinet && !hasSession) {
		const loginUrl = new URL('/login', request.url)
		loginUrl.searchParams.set('next', pathname)
		return NextResponse.redirect(loginUrl)
	}

	return NextResponse.next()
}

export const config = {
	matcher: [
		'/login',
		'/register',
		'/portfolio',
		'/portfolio/:path*',
		'/director/:path*',
		'/manager/:path*',
		'/mentor/:path*',
		'/support/:path*',
		'/student/:path*',
	],
}
