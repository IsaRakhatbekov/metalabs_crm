/**
 * API аккаунтов: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET    /users?login=
 *   GET    /users/:id
 *   POST   /users
 *   PATCH  /users/:id
 */

import type { AuthUser, CreateAuthUserInput, UserStatus } from '../model/types'
import { usersMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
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
		Pick<AuthUser, 'status' | 'profileId' | 'fullName' | 'phone' | 'password'>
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

export async function listUsersByStatus(
	status: UserStatus,
): Promise<AuthUser[]> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/users?status=${encodeURIComponent(status)}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) throw new Error('Не удалось загрузить пользователей')
		return readJson(response)
	}

	return usersMock.filter(user => user.status === status)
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
	}
}
