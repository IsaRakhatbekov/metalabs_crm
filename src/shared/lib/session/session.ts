/** Cookie-сессия: хранение id текущего пользователя. */

import { cookies } from 'next/headers'

export const SESSION_COOKIE = 'ml_session'

export type SessionPayload = {
	userId: string
}

export async function getSession(): Promise<SessionPayload | null> {
	const store = await cookies()
	const userId = store.get(SESSION_COOKIE)?.value

	if (!userId) {
		return null
	}

	return { userId }
}

export async function setSession(userId: string): Promise<void> {
	const store = await cookies()
	store.set(SESSION_COOKIE, userId, {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		path: '/',
		maxAge: 60 * 60 * 24 * 30,
	})
}

export async function clearSession(): Promise<void> {
	const store = await cookies()
	store.delete(SESSION_COOKIE)
}
