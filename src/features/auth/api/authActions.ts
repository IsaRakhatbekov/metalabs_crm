'use server'

/** Login / logout / регистрация студента по коду группы. */

import { getGroupByCode } from '@/entities/group'
import { ensurePaymentFromGroup } from '@/entities/payment'
import { createStudent, type EnrollmentFormat } from '@/entities/student'
import {
	createAuthUser,
	getUserById,
	getUserByLogin,
	homePathForRole,
	type AuthUser,
} from '@/entities/user'
import { clearSession, getSession, setSession } from '@/shared/lib/session'

export type AuthActionResult =
	| { ok: true; redirectTo: string }
	| { ok: false; error: string }

export async function getCurrentUser(): Promise<AuthUser | null> {
	const session = await getSession()
	if (!session) return null

	const user = await getUserById(session.userId)
	if (!user || user.status !== 'active') return null

	return user
}

export async function loginAction(
	login: string,
	password: string,
): Promise<AuthActionResult> {
	const trimmedLogin = login.trim()
	if (!trimmedLogin || !password) {
		return { ok: false, error: 'Введите логин и пароль' }
	}

	const user = await getUserByLogin(trimmedLogin)

	if (!user || user.password !== password) {
		return { ok: false, error: 'Неверный логин или пароль' }
	}

	if (user.status !== 'active') {
		return { ok: false, error: 'Аккаунт недоступен' }
	}

	await setSession(user.id)
	return { ok: true, redirectTo: homePathForRole(user.role) }
}

export async function logoutAction(): Promise<void> {
	await clearSession()
}

export async function registerStudentAction(input: {
	fullName: string
	phone: string
	login: string
	password: string
	groupCode: string
	enrollmentFormat: EnrollmentFormat
}): Promise<AuthActionResult> {
	const fullName = input.fullName.trim()
	const phone = input.phone.trim()
	const login = input.login.trim().toLowerCase()
	const password = input.password
	const groupCode = input.groupCode.trim()

	if (!fullName || !phone || !login || !password || !groupCode) {
		return { ok: false, error: 'Заполните все поля' }
	}

	if (input.enrollmentFormat !== 'online' && input.enrollmentFormat !== 'offline') {
		return { ok: false, error: 'Укажите формат обучения' }
	}

	if (password.length < 6) {
		return { ok: false, error: 'Пароль не короче 6 символов' }
	}

	const group = await getGroupByCode(groupCode)
	if (!group) {
		return { ok: false, error: 'Группа с таким кодом не найдена' }
	}

	const existing = await getUserByLogin(login)
	if (existing) {
		return { ok: false, error: 'Логин уже занят' }
	}

	try {
		const student = await createStudent({
			fullName,
			phone,
			gmail: '',
			parentContacts: { name: '', phone: '' },
			login,
			groupId: group.id,
			status: 'active',
			enrollmentFormat: input.enrollmentFormat,
		})

		await ensurePaymentFromGroup(student.id, group.id)

		const user = await createAuthUser({
			login,
			password,
			fullName,
			phone,
			role: 'student',
			status: 'active',
			profileId: student.id,
		})

		await setSession(user.id)
		return { ok: true, redirectTo: homePathForRole('student') }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось зарегистрироваться'
		return { ok: false, error: message }
	}
}
