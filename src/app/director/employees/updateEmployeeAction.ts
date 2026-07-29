'use server'

import { revalidatePath } from 'next/cache'
import {
	getEmployeeById,
	updateEmployee,
	type EmployeeFilterSection,
	type EmployeeRole,
} from '@/entities/employee'
import { createPosition, getPositionById } from '@/entities/position'
import {
	createAuthUser,
	getUserByLogin,
	getUserByProfileId,
	updateAuthUser,
} from '@/entities/user'
import { getCurrentUser } from '@/features/auth'

export type UpdateEmployeeActionResult =
	| { ok: true }
	| { ok: false; error: string }

const FILTER_SECTIONS: EmployeeFilterSection[] = [
	'all',
	'mentor-support',
	'managers',
	'other',
]

const NEW_POSITION = '__new__'

function roleNeedsCredentials(role: EmployeeRole | null): boolean {
	return role === 'mentor' || role === 'support' || role === 'manager'
}

export async function updateEmployeeAction(input: {
	employeeId: string
	fullName: string
	phone: string
	positionId: string
	newPositionName?: string
	login: string
	password: string
	salary: string
	filterSection: EmployeeFilterSection
}): Promise<UpdateEmployeeActionResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const employee = await getEmployeeById(input.employeeId)
	if (!employee || employee.status === 'archived') {
		return { ok: false, error: 'Сотрудник не найден' }
	}

	const fullName = input.fullName.trim()
	const phone = input.phone.trim()
	const login = input.login.trim().toLowerCase()
	const password = input.password
	const salaryDigits = input.salary.trim().replace(/\D/g, '')
	const salary = Number(salaryDigits)
	const filterSection = input.filterSection

	if (!fullName || !phone || !salaryDigits) {
		return { ok: false, error: 'Заполните все поля' }
	}

	if (!Number.isFinite(salary) || salary <= 0) {
		return { ok: false, error: 'Укажите оклад' }
	}

	if (!FILTER_SECTIONS.includes(filterSection)) {
		return { ok: false, error: 'Некорректный раздел' }
	}

	try {
		let positionId = input.positionId
		let role: EmployeeRole = 'support'
		let systemRole: EmployeeRole | null = 'support'

		if (positionId === NEW_POSITION) {
			const name = (input.newPositionName ?? '').trim()
			if (!name) {
				return { ok: false, error: 'Укажите название должности' }
			}
			const created = await createPosition({ name })
			positionId = created.id
			systemRole = created.systemRole
			role = created.systemRole ?? 'support'
		} else {
			const position = await getPositionById(positionId)
			if (!position) {
				return { ok: false, error: 'Должность не найдена' }
			}
			systemRole = position.systemRole
			role = position.systemRole ?? 'support'
		}

		const needsCredentials = roleNeedsCredentials(systemRole)
		const authUser = await getUserByProfileId(employee.id)
		const nextLogin = needsCredentials
			? login || employee.login
			: ''

		if (needsCredentials) {
			if (!nextLogin) {
				return { ok: false, error: 'Укажите логин' }
			}
			if (password && password.length < 6) {
				return { ok: false, error: 'Пароль не короче 6 символов' }
			}
			if (!authUser && !password) {
				return { ok: false, error: 'Укажите пароль' }
			}
		}

		await updateEmployee(employee.id, {
			fullName,
			phone,
			role,
			positionId,
			salary,
			filterSection,
			login: nextLogin,
		})

		if (needsCredentials) {
			if (authUser) {
				const authPatch: Parameters<typeof updateAuthUser>[1] = {
					fullName,
					phone,
					status: 'active',
				}
				if (password) authPatch.password = password
				await updateAuthUser(authUser.id, authPatch)
			} else {
				const existingLogin = await getUserByLogin(nextLogin)
				if (existingLogin) {
					return { ok: false, error: 'Логин уже занят' }
				}
				await createAuthUser({
					login: nextLogin,
					password,
					fullName,
					phone,
					role,
					status: 'active',
					profileId: employee.id,
				})
			}
		} else if (authUser) {
			await updateAuthUser(authUser.id, {
				status: 'disabled',
				fullName,
				phone,
			})
		}

		revalidatePath('/director/employees')
		revalidatePath(`/director/employees/${employee.id}`)
		revalidatePath('/manager/employees')

		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось сохранить изменения'
		return { ok: false, error: message }
	}
}
