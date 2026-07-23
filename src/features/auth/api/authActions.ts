'use server'

/** Login / logout / регистрация / апрув заявок. */

import { revalidatePath } from 'next/cache'
import { createEmployee } from '@/entities/employee'
import {
	createStaffApplication,
	getStaffApplicationById,
	updateStaffApplication,
	type StaffApplicationRole,
} from '@/entities/staff-application'
import { createStudent } from '@/entities/student'
import {
	createAuthUser,
	getUserById,
	getUserByLogin,
	homePathForRole,
	updateAuthUser,
	type AuthUser,
} from '@/entities/user'
import { clearSession, getSession, setSession } from '@/shared/lib/session'

export type AuthActionResult =
	| { ok: true; redirectTo: string }
	| { ok: false; error: string }

export type RegisterStaffResult =
	| { ok: true; message: string }
	| { ok: false; error: string }

export type ReviewApplicationResult =
	| { ok: true }
	| { ok: false; error: string }

function nowIsoDate(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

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

	if (user.status === 'pending') {
		return { ok: false, error: 'Заявка ещё на проверке' }
	}

	if (user.status === 'rejected') {
		return { ok: false, error: 'Заявка отклонена' }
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
}): Promise<AuthActionResult> {
	const fullName = input.fullName.trim()
	const phone = input.phone.trim()
	const login = input.login.trim().toLowerCase()
	const password = input.password

	if (!fullName || !phone || !login || !password) {
		return { ok: false, error: 'Заполните все поля' }
	}

	if (password.length < 6) {
		return { ok: false, error: 'Пароль не короче 6 символов' }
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
			groupId: 'unassigned',
			status: 'active',
		})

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

export async function registerStaffAction(input: {
	fullName: string
	phone: string
	login: string
	password: string
	role: StaffApplicationRole
}): Promise<RegisterStaffResult> {
	const fullName = input.fullName.trim()
	const phone = input.phone.trim()
	const login = input.login.trim().toLowerCase()
	const password = input.password

	if (!fullName || !phone || !login || !password) {
		return { ok: false, error: 'Заполните все поля' }
	}

	if (password.length < 6) {
		return { ok: false, error: 'Пароль не короче 6 символов' }
	}

	const existing = await getUserByLogin(login)
	if (existing) {
		return { ok: false, error: 'Логин уже занят' }
	}

	try {
		const user = await createAuthUser({
			login,
			password,
			fullName,
			phone,
			role: input.role,
			status: 'pending',
			profileId: null,
		})

		await createStaffApplication({
			userId: user.id,
			fullName,
			phone,
			login,
			role: input.role,
		})

		return {
			ok: true,
			message: 'Заявка отправлена. Войти можно после одобрения.',
		}
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось отправить заявку'
		return { ok: false, error: message }
	}
}

export async function approveStaffApplicationAction(
	applicationId: string,
): Promise<ReviewApplicationResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || (reviewer.role !== 'manager' && reviewer.role !== 'director')) {
		return { ok: false, error: 'Нет доступа' }
	}

	const application = await getStaffApplicationById(applicationId)
	if (!application || application.status !== 'pending') {
		return { ok: false, error: 'Заявка не найдена' }
	}

	const employee = await createEmployee({
		fullName: application.fullName,
		phone: application.phone,
		login: application.login,
		role: application.role,
		status: 'active',
	})

	await updateAuthUser(application.userId, {
		status: 'active',
		profileId: employee.id,
	})

	await updateStaffApplication(applicationId, {
		status: 'approved',
		reviewedAt: `${nowIsoDate()}T12:00:00`,
		reviewedByUserId: reviewer.id,
	})

	revalidatePath('/manager/employees')
	revalidatePath('/director/employees')

	return { ok: true }
}

export async function rejectStaffApplicationAction(
	applicationId: string,
): Promise<ReviewApplicationResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || (reviewer.role !== 'manager' && reviewer.role !== 'director')) {
		return { ok: false, error: 'Нет доступа' }
	}

	const application = await getStaffApplicationById(applicationId)
	if (!application || application.status !== 'pending') {
		return { ok: false, error: 'Заявка не найдена' }
	}

	await updateAuthUser(application.userId, { status: 'rejected' })
	await updateStaffApplication(applicationId, {
		status: 'rejected',
		reviewedAt: `${nowIsoDate()}T12:00:00`,
		reviewedByUserId: reviewer.id,
	})

	revalidatePath('/manager/employees')
	revalidatePath('/director/employees')

	return { ok: true }
}
