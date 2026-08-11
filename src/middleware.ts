import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getUserById, homePathForRole, roleForPrefix } from '@/entities/user'

const SESSION_COOKIE = 'ml_session'

const PUBLIC_PATHS = ['/login', '/register', '/portfolio']

const ROLE_PREFIXES = [
	'/director',
	'/manager',
	'/mentor',
	'/support',
	'/student',
	'/marketing',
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

		// Кука валидна, но раздел не принадлежит ни одной из ролей пользователя
		// (напр. менеджер зашёл на /director/*) — раньше middleware это
		// пропускал, показывая чужой кабинет; действия там всё равно отказывали
		// через getCurrentUser(), но незаметно для пользователя. Теперь сразу
		// уводим в свой кабинет.
		//
		// Проверяем по `roles` (весь набор ролей логина), а не по `role`
		// (активная роль сейчас) — важно для мультиролевых пользователей
		// (R1): middleware выполняется в отдельном процессе/окружении и не
		// видит мутации `role`/`profileId`, которые делает switchActiveRoleAction
		// в основном серверном процессе (моки — in-memory массив без общего
		// хранилища). `roles` при переключении не меняется, поэтому проверка
		// по нему остаётся корректной даже со устаревшим снимком данных.
		const requiredRole = roleForPrefix(cabinetPrefix)
		const roles = user.roles?.length ? user.roles : [user.role]
		if (requiredRole && !roles.includes(requiredRole)) {
			const fallbackRole = roles.includes(user.role) ? user.role : roles[0]
			return NextResponse.redirect(
				new URL(homePathForRole(fallbackRole), request.url),
			)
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
		'/marketing/:path*',
	],
}
