/**
 * API сотрудников: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL — методы ходят на бэк.
 *
 * Пути:
 *   GET    /employees
 *   GET    /employees?role=&status=
 *   GET    /employees/:id
 *   POST   /employees  body: profile + password (бэк создаёт employee + user)
 *   PATCH  /employees/:id
 *   DELETE /employees/:id
 *   POST   /employees/:id/advances
 *   POST   /employees/:id/piece-work-payments
 */

/**
 * groupsMock — из api/mocks напрямую, а не из барреля entities/group: тот
 * реэкспортирует UI-компоненты (GroupCard и т.п.) с .scss, что ломает импорт
 * этого файла из окружений без сборщика Next.js (например telegram-bot/).
 */
import { groupsMock } from '@/entities/group/api/mocks'
import { createAuthUser, getUserByLogin } from '@/entities/user'
import type {
	AdvanceRecord,
	CreateEmployeeInput,
	EmployeeFull,
	EmployeePlan,
	EmployeePlanProgressRecord,
	EmployeeRole,
	EmployeeStatus,
	PieceWorkPaymentRecord,
	SalaryChange,
	UpdateEmployeeInput,
} from '../model/types'
import { employeesMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetEmployeesParams = {
	role?: EmployeeRole
	status?: EmployeeStatus
}

function todayIsoDate(): string {
	return new Date().toISOString().slice(0, 10)
}

function buildSalaryHistorySeed(
	salary: number | null,
	existing?: SalaryChange[],
): SalaryChange[] {
	if (existing) return existing
	if (!salary || salary <= 0) return []
	return [
		{
			id: `sal-${Date.now()}`,
			amount: salary,
			changedAt: todayIsoDate(),
		},
	]
}

function buildQuery(params: GetEmployeesParams): string {
	const search = new URLSearchParams()
	if (params.role) search.set('role', params.role)
	if (params.status) search.set('status', params.status)
	const query = search.toString()
	return query ? `?${query}` : ''
}

function filterEmployees(params: GetEmployeesParams): EmployeeFull[] {
	return employeesMock.filter(employee => {
		if (params.role && employee.role !== params.role) return false
		if (params.status && employee.status !== params.status) return false
		return true
	})
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

/** Пока нет NEXT_PUBLIC_API_URL — моки. */

export async function getEmployees(
	params: GetEmployeesParams | EmployeeRole = {},
): Promise<EmployeeFull[]> {
	const normalized: GetEmployeesParams =
		typeof params === 'string' ? { role: params } : params

	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employees${buildQuery(normalized)}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) {
			throw new Error('Не удалось загрузить сотрудников')
		}

		return readJson(response)
	}

	return filterEmployees(normalized)
}

export async function getEmployeeById(
	id: string,
): Promise<EmployeeFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employees/${id}`, {
			cache: 'no-store',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось загрузить сотрудника')
		}

		return readJson(response)
	}

	return employeesMock.find(employee => employee.id === id) ?? null
}

export async function createEmployee(
	input: CreateEmployeeInput,
): Promise<EmployeeFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employees`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 409) {
			throw new Error('Логин уже занят')
		}

		if (!response.ok) {
			throw new Error('Не удалось создать сотрудника')
		}

		return readJson(response)
	}

	const { password, salaryHistory, advances, plans, pieceWorkPayments, ...profile } =
		input
	const login = profile.login.trim().toLowerCase()

	if (password) {
		if (!login) {
			throw new Error('Укажите логин')
		}
		const existing = await getUserByLogin(login)
		if (existing) {
			throw new Error('Логин уже занят')
		}
	}

	const prefix =
		profile.role === 'mentor'
			? 'user-m'
			: profile.role === 'manager'
				? 'user-mgr'
				: 'user-s'

	const employee: EmployeeFull = {
		id: `${prefix}-${Date.now()}`,
		...profile,
		login: password ? login : '',
		salaryHistory: buildSalaryHistorySeed(profile.salary, salaryHistory),
		advances: advances ?? [],
		pieceWorkPayments: pieceWorkPayments ?? [],
		plans: plans ?? [],
	}

	employeesMock.push(employee)

	if (password) {
		await createAuthUser({
			login: employee.login,
			password,
			fullName: employee.fullName,
			phone: employee.phone,
			role: employee.role,
			roles: [employee.role],
			status: 'active',
			profileId: employee.id,
		})
	}

	return employee
}

export async function updateEmployee(
	id: string,
	input: UpdateEmployeeInput,
): Promise<EmployeeFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employees/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось обновить сотрудника')
		}

		return readJson(response)
	}

	const index = employeesMock.findIndex(employee => employee.id === id)

	if (index === -1) {
		return null
	}

	const current = employeesMock[index]
	const nextSalary = input.salary ?? current.salary
	let nextHistory = input.salaryHistory ?? current.salaryHistory

	if (
		input.salary != null &&
		input.salary !== current.salary &&
		input.salaryHistory == null
	) {
		nextHistory = [
			{
				id: `sal-${Date.now()}`,
				amount: input.salary,
				changedAt: todayIsoDate(),
			},
			...current.salaryHistory,
		]
	}

	const updated: EmployeeFull = {
		...current,
		...input,
		salary: nextSalary,
		salaryHistory: nextHistory,
		advances: input.advances ?? current.advances,
		pieceWorkPayments: input.pieceWorkPayments ?? current.pieceWorkPayments,
		plans: input.plans ?? current.plans,
	}

	employeesMock[index] = updated
	syncEmployeeInGroups(updated)

	return updated
}

export async function addEmployeeAdvance(
	employeeId: string,
	input: {
		amount: number
		issuedAt?: string
		note?: string
		source?: AdvanceRecord['source']
	},
): Promise<EmployeeFull | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employees/${employeeId}/advances`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(input),
			},
		)

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось зафиксировать аванс')
		return readJson(response)
	}

	const index = employeesMock.findIndex(employee => employee.id === employeeId)
	if (index === -1) return null

	const amount = input.amount
	if (!Number.isFinite(amount) || amount <= 0) {
		throw new Error('Укажите сумму аванса')
	}

	const record: AdvanceRecord = {
		id: `adv-${Date.now()}`,
		amount,
		issuedAt: input.issuedAt?.trim() || todayIsoDate(),
		note: input.note?.trim() || undefined,
		source: input.source ?? 'manual',
	}

	const current = employeesMock[index]
	const updated: EmployeeFull = {
		...current,
		advances: [record, ...current.advances],
	}

	employeesMock[index] = updated
	return updated
}

export async function addEmployeePiecePayment(
	employeeId: string,
	input: {
		amount: number
		paidAt?: string
		note?: string
		source?: PieceWorkPaymentRecord['source']
	},
): Promise<EmployeeFull | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employees/${employeeId}/piece-work-payments`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(input),
			},
		)

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось зафиксировать выплату')
		return readJson(response)
	}

	const index = employeesMock.findIndex(employee => employee.id === employeeId)
	if (index === -1) return null

	const amount = input.amount
	if (!Number.isFinite(amount) || amount <= 0) {
		throw new Error('Укажите сумму выплаты')
	}

	const record: PieceWorkPaymentRecord = {
		id: `pwp-${Date.now()}`,
		amount,
		paidAt: input.paidAt?.trim() || todayIsoDate(),
		note: input.note?.trim() || undefined,
		source: input.source ?? 'manual',
	}

	const current = employeesMock[index]
	const updated: EmployeeFull = {
		...current,
		pieceWorkPayments: [record, ...current.pieceWorkPayments],
	}

	employeesMock[index] = updated
	return updated
}

export async function addEmployeePlan(
	employeeId: string,
	input: {
		title: string
		targetValue: number
		description?: string
		bonusAmount: number
		deadline: string
	},
): Promise<EmployeeFull | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employees/${employeeId}/plans`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(input),
			},
		)

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось создать план')
		return readJson(response)
	}

	const index = employeesMock.findIndex(employee => employee.id === employeeId)
	if (index === -1) return null

	if (!input.title.trim()) {
		throw new Error('Укажите название плана')
	}
	if (!Number.isFinite(input.targetValue) || input.targetValue <= 0) {
		throw new Error('Укажите значение цели')
	}
	if (!Number.isFinite(input.bonusAmount) || input.bonusAmount < 0) {
		throw new Error('Укажите сумму премии')
	}
	if (!input.deadline.trim()) {
		throw new Error('Укажите дедлайн плана')
	}

	const plan: EmployeePlan = {
		id: `plan-${Date.now()}`,
		title: input.title.trim(),
		targetValue: input.targetValue,
		description: input.description?.trim() || undefined,
		bonusAmount: input.bonusAmount,
		deadline: input.deadline,
		status: 'active',
		createdAt: todayIsoDate(),
		progress: [],
	}

	const current = employeesMock[index]
	const updated: EmployeeFull = {
		...current,
		plans: [plan, ...current.plans],
	}

	employeesMock[index] = updated
	return updated
}

export async function markEmployeePlanFulfilled(
	employeeId: string,
	planId: string,
): Promise<EmployeeFull | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employees/${employeeId}/plans/${planId}/fulfill`,
			{ method: 'POST' },
		)

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось отметить план выполненным')
		return readJson(response)
	}

	const index = employeesMock.findIndex(employee => employee.id === employeeId)
	if (index === -1) return null

	const current = employeesMock[index]
	const updated: EmployeeFull = {
		...current,
		plans: current.plans.map(plan =>
			plan.id === planId
				? { ...plan, status: 'fulfilled' as const, fulfilledAt: todayIsoDate() }
				: plan,
		),
	}

	employeesMock[index] = updated
	return updated
}

/** Активные (не откаченные) записи прогресса — это и есть текущее «X из Y». */
function activePlanProgressCount(plan: EmployeePlan): number {
	return plan.progress.filter(item => !item.revokedAt).length
}

export async function logEmployeePlanProgress(
	employeeId: string,
	planId: string,
	input: { note?: string; loggedBy: string },
): Promise<EmployeeFull | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employees/${employeeId}/plans/${planId}/progress`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(input),
			},
		)

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось зафиксировать прогресс')
		return readJson(response)
	}

	const index = employeesMock.findIndex(employee => employee.id === employeeId)
	if (index === -1) return null

	const current = employeesMock[index]
	const plan = current.plans.find(item => item.id === planId)
	if (!plan) throw new Error('План не найден')
	if (plan.status !== 'active') {
		throw new Error('План уже завершён')
	}

	const record: EmployeePlanProgressRecord = {
		id: `planprog-${Date.now()}`,
		note: input.note?.trim() || undefined,
		loggedAt: todayIsoDate(),
		loggedBy: input.loggedBy,
	}

	const updated: EmployeeFull = {
		...current,
		plans: current.plans.map(item => {
			if (item.id !== planId) return item
			const nextProgress = [...item.progress, record]
			const reachedTarget =
				activePlanProgressCount({ ...item, progress: nextProgress }) >=
				item.targetValue
			return {
				...item,
				progress: nextProgress,
				status: reachedTarget ? ('fulfilled' as const) : item.status,
				fulfilledAt: reachedTarget ? todayIsoDate() : item.fulfilledAt,
			}
		}),
	}

	employeesMock[index] = updated
	return updated
}

export async function revokeEmployeePlanProgress(
	employeeId: string,
	planId: string,
	progressId: string,
	reason: string,
): Promise<EmployeeFull | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employees/${employeeId}/plans/${planId}/progress/${progressId}/revoke`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ reason }),
			},
		)

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось откатить запись')
		return readJson(response)
	}

	const index = employeesMock.findIndex(employee => employee.id === employeeId)
	if (index === -1) return null

	const trimmedReason = reason.trim()
	if (!trimmedReason) {
		throw new Error('Укажите причину отката')
	}

	const current = employeesMock[index]
	const plan = current.plans.find(item => item.id === planId)
	if (!plan) throw new Error('План не найден')
	const record = plan.progress.find(item => item.id === progressId)
	if (!record) throw new Error('Запись не найдена')
	if (record.revokedAt) throw new Error('Запись уже откачена')

	const updated: EmployeeFull = {
		...current,
		plans: current.plans.map(item => {
			if (item.id !== planId) return item
			const nextProgress = item.progress.map(entry =>
				entry.id === progressId
					? {
							...entry,
							revokedAt: todayIsoDate(),
							revokedReason: trimmedReason,
						}
					: entry,
			)
			const stillReachesTarget =
				activePlanProgressCount({ ...item, progress: nextProgress }) >=
				item.targetValue
			const shouldRevert = item.status === 'fulfilled' && !stillReachesTarget

			return {
				...item,
				progress: nextProgress,
				status: shouldRevert ? ('active' as const) : item.status,
				fulfilledAt: shouldRevert ? undefined : item.fulfilledAt,
			}
		}),
	}

	employeesMock[index] = updated
	return updated
}

export async function deleteEmployee(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employees/${id}`, {
			method: 'DELETE',
		})

		if (response.status === 404) {
			return false
		}

		if (!response.ok) {
			throw new Error('Не удалось удалить сотрудника')
		}

		return true
	}

	const index = employeesMock.findIndex(employee => employee.id === id)

	if (index === -1) {
		return false
	}

	employeesMock.splice(index, 1)

	const unassigned = { id: 'unassigned', name: 'Не назначен' }

	for (const group of groupsMock) {
		if (group.mentor.id === id) {
			group.mentor = unassigned
		}
		if (group.support.id === id) {
			group.support = unassigned
		}
	}

	return true
}

/** Имя в группах держим в синхроне с карточкой сотрудника. */
function syncEmployeeInGroups(updated: EmployeeFull) {
	const member = { id: updated.id, name: updated.fullName }

	for (const group of groupsMock) {
		if (group.mentor.id === updated.id) {
			group.mentor = member
		}
		if (group.support.id === updated.id) {
			group.support = member
		}
	}
}
