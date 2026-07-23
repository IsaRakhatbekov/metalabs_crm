/**
 * API сотрудников: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL — методы ходят на бэк.
 *
 * Пути:
 *   GET    /employees
 *   GET    /employees?role=&status=
 *   GET    /employees/:id
 *   POST   /employees
 *   PATCH  /employees/:id
 *   DELETE /employees/:id
 */

import { groupsMock } from '@/entities/group'
import type {
	CreateEmployeeInput,
	EmployeeFull,
	EmployeeRole,
	EmployeeStatus,
	UpdateEmployeeInput,
} from '../model/types'
import { employeesMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetEmployeesParams = {
	role?: EmployeeRole
	status?: EmployeeStatus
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

		if (!response.ok) {
			throw new Error('Не удалось создать сотрудника')
		}

		return readJson(response)
	}

	const prefix = input.role === 'mentor' ? 'user-m' : 'user-s'
	const employee: EmployeeFull = {
		id: `${prefix}-${Date.now()}`,
		...input,
	}

	employeesMock.push(employee)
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

	const updated: EmployeeFull = {
		...employeesMock[index],
		...input,
	}

	employeesMock[index] = updated
	syncEmployeeInGroups(updated)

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
