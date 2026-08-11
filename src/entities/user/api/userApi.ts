/**
 * API аккаунтов: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET    /users?login=
 *   GET    /users?role=
 *   GET    /users/:id
 *   POST   /users
 *   PATCH  /users/:id
 */

import type { AuthUser, CreateAuthUserInput, UserRole } from '../model/types'
import { usersMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetUsersParams = {
	role?: UserRole
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getUsers(
	params: GetUsersParams = {},
): Promise<AuthUser[]> {
	if (API_BASE) {
		const search = new URLSearchParams()
		if (params.role) search.set('role', params.role)
		const query = search.toString()
		const response = await fetch(
			`${API_BASE}/users${query ? `?${query}` : ''}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) throw new Error('Не удалось загрузить пользователей')
		return readJson(response)
	}

	return usersMock.filter(user => {
		if (params.role && user.role !== params.role) return false
		return true
	})
}

export async function getUserById(id: string): Promise<AuthUser | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/users/${id}`, {
			cache: 'no-store',
		})

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось загрузить пользователя')
		return readJson(response)
	}

	return usersMock.find(user => user.id === id) ?? null
}

export async function getUserByLogin(login: string): Promise<AuthUser | null> {
	const normalized = login.trim().toLowerCase()

	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/users?login=${encodeURIComponent(normalized)}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) throw new Error('Не удалось найти пользователя')
		const list = await readJson<AuthUser[]>(response)
		return list[0] ?? null
	}

	return (
		usersMock.find(user => user.login.toLowerCase() === normalized) ?? null
	)
}

export async function getUserByProfileId(
	profileId: string,
): Promise<AuthUser | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/users?profileId=${encodeURIComponent(profileId)}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) throw new Error('Не удалось найти пользователя')
		const list = await readJson<AuthUser[]>(response)
		return list[0] ?? null
	}

	return usersMock.find(user => user.profileId === profileId) ?? null
}

export async function createAuthUser(
	input: CreateAuthUserInput,
): Promise<AuthUser> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/users`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (!response.ok) throw new Error('Не удалось создать пользователя')
		return readJson(response)
	}

	const existing = await getUserByLogin(input.login)
	if (existing) {
		throw new Error('Логин уже занят')
	}

	const user: AuthUser = {
		id: `auth-${Date.now()}`,
		...input,
		login: input.login.trim().toLowerCase(),
	}

	usersMock.push(user)
	return user
}

export async function updateAuthUser(
	id: string,
	input: Partial<
		Pick<
			AuthUser,
			'status' | 'profileId' | 'fullName' | 'phone' | 'password' | 'role'
		>
	>,
): Promise<AuthUser | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/users/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось обновить пользователя')
		return readJson(response)
	}

	const index = usersMock.findIndex(user => user.id === id)
	if (index === -1) return null

	const updated: AuthUser = { ...usersMock[index], ...input }
	usersMock[index] = updated
	return updated
}

export function homePathForRole(role: AuthUser['role']): string {
	switch (role) {
		case 'director':
			return '/director'
		case 'manager':
			return '/manager'
		case 'mentor':
			return '/mentor'
		case 'support':
			return '/support'
		case 'student':
			return '/student'
		case 'marketing':
			return '/marketing'
	}
}

/** Обратное соответствие: префикс раздела → роль, которой он принадлежит. */
export function roleForPrefix(prefix: string): UserRole | null {
	switch (prefix) {
		case '/director':
			return 'director'
		case '/manager':
			return 'manager'
		case '/mentor':
			return 'mentor'
		case '/support':
			return 'support'
		case '/student':
			return 'student'
		case '/marketing':
			return 'marketing'
		default:
			return null
	}
}
