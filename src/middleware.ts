import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getUserById, homePathForRole } from '@/entities/user'

const SESSION_COOKIE = 'ml_session'

const PUBLIC_PATHS = ['/login', '/register', '/portfolio']

const ROLE_PREFIXES = [
	'/director',
	'/manager',
	'/mentor',
	'/support',
	'/student',
] as const

export async function middleware(request: NextRequest) {
	const { pathname } = request.nextUrl
	const sessionUserId = request.cookies.get(SESSION_COOKIE)?.value
	const isPublic = PUBLIC_PATHS.some(
		path => pathname === path || pathname.startsWith(`${path}/`),
	)
	const cabinetPrefix = ROLE_PREFIXES.find(
		prefix => pathname === prefix || pathname.startsWith(`${prefix}/`),
	)

	if (isPublic) {
		if (sessionUserId && (pathname === '/login' || pathname === '/register')) {
			return NextResponse.redirect(new URL('/', request.url))
		}
		return NextResponse.next()
	}

	if (cabinetPrefix) {
		if (!sessionUserId) {
			const loginUrl = new URL('/login', request.url)
			loginUrl.searchParams.set('next', pathname)
			return NextResponse.redirect(loginUrl)
		}

		const user = await getUserById(sessionUserId)

		if (!user || user.status !== 'active') {
			const loginUrl = new URL('/login', request.url)
			loginUrl.searchParams.set('next', pathname)
			const response = NextResponse.redirect(loginUrl)
			response.cookies.delete(SESSION_COOKIE)
			return response
		}

		// Кука валидна, но роль не совпадает с разделом (напр. менеджер зашёл
		// на /director/*) — раньше middleware это пропускал, показывая чужой
		// кабинет; действия там всё равно отказывали через getCurrentUser(),
		// но незаметно для пользователя. Теперь сразу уводим в свой кабинет.
		const expectedPrefix = homePathForRole(user.role)
		if (cabinetPrefix !== expectedPrefix) {
			return NextResponse.redirect(new URL(expectedPrefix, request.url))
		}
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
