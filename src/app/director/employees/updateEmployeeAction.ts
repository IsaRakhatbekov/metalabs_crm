'use server'

import { revalidatePath } from 'next/cache'
import {
	getEmployeeById,
	updateEmployee,
	type EmployeeAccessLevel,
	type EmployeeFilterSection,
	type EmployeeRole,
	type SalaryType,
} from '@/entities/employee'
import {
	createEmployeeSection,
	getEmployeeSections,
} from '@/entities/employee-section'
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

const NEW_POSITION = '__new__'
const NEW_SECTION = '__new__'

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
	salaryType: SalaryType
	salary: string
	workNormDays: string
	filterSection: EmployeeFilterSection
	newSectionName?: string
	/** Только для менеджера — по умолчанию 'full' */
	accessLevel?: EmployeeAccessLevel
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
	const salaryType = input.salaryType
	const salaryDigits = input.salary.trim().replace(/\D/g, '')
	const salary = salaryDigits ? Number(salaryDigits) : null
	const workNormDaysDigits = input.workNormDays.trim().replace(/\D/g, '')
	const workNormDays = workNormDaysDigits ? Number(workNormDaysDigits) : null
	let filterSection = input.filterSection

	if (!fullName || !phone) {
		return { ok: false, error: 'Заполните все поля' }
	}

	if (salaryType !== 'piece' && (!salary || salary <= 0)) {
		return { ok: false, error: 'Укажите оклад' }
	}

	if (salaryType === 'workday' && (!workNormDays || workNormDays <= 0)) {
		return { ok: false, error: 'Укажите норму рабочих дней в месяц' }
	}

	try {
		if (filterSection === NEW_SECTION) {
			const name = (input.newSectionName ?? '').trim()
			if (!name) {
				return { ok: false, error: 'Укажите название раздела' }
			}
			const created = await createEmployeeSection({ name })
			filterSection = created.id
		} else if (filterSection !== 'all') {
			const sections = await getEmployeeSections()
			if (!sections.some(section => section.id === filterSection)) {
				return { ok: false, error: 'Некорректный раздел' }
			}
		}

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
			salaryType,
			salary: salaryType === 'piece' ? null : salary,
			workNormDays: salaryType === 'workday' ? workNormDays : null,
			filterSection,
			login: nextLogin,
			accessLevel:
				role === 'manager'
					? (input.accessLevel ?? employee.accessLevel)
					: 'full',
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
					roles: [role],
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
