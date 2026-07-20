import { groupsMock } from '@/entities/group'
import type {
	CreateEmployeeInput,
	EmployeeFull,
	EmployeeRole,
	UpdateEmployeeInput,
} from '../model/types'
import { employeesMock } from './mocks'

/** Пока бэка нет — работаем с моками. Потом заменить на fetch. */

export async function getEmployees(
	role?: EmployeeRole,
): Promise<EmployeeFull[]> {
	if (!role) {
		return employeesMock
	}

	return employeesMock.filter(employee => employee.role === role)
}

export async function getEmployeeById(
	id: string,
): Promise<EmployeeFull | null> {
	return employeesMock.find(employee => employee.id === id) ?? null
}

export async function createEmployee(
	input: CreateEmployeeInput,
): Promise<EmployeeFull> {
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
