'use server'

import { revalidatePath } from 'next/cache'
import {
	createEmployee,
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
import { getCurrentUser } from '@/features/auth'

export type CreateEmployeeActionResult =
	| { ok: true }
	| { ok: false; error: string }

const NEW_POSITION = '__new__'
const NEW_SECTION = '__new__'

function roleNeedsCredentials(role: EmployeeRole | null): boolean {
	return role === 'mentor' || role === 'support' || role === 'manager'
}

export async function createEmployeeAction(input: {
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
}): Promise<CreateEmployeeActionResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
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

		if (needsCredentials) {
			if (!login || !password) {
				return { ok: false, error: 'Укажите логин и пароль' }
			}
			if (password.length < 6) {
				return { ok: false, error: 'Пароль не короче 6 символов' }
			}
		}

		await createEmployee({
			fullName,
			phone,
			login: needsCredentials ? login : '',
			password: needsCredentials ? password : undefined,
			role,
			positionId,
			status: 'active',
			accessLevel: role === 'manager' ? (input.accessLevel ?? 'full') : 'full',
			salaryType,
			salary: salaryType === 'piece' ? null : salary,
			workNormDays: salaryType === 'workday' ? workNormDays : null,
			filterSection,
		})

		revalidatePath('/director/employees')
		revalidatePath('/manager/employees')

		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось создать сотрудника'
		return { ok: false, error: message }
	}
}
