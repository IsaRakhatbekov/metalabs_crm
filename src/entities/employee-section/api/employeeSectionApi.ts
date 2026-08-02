/**
 * API разделов сотрудников.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET  /employee-sections
 *   POST /employee-sections
 */

import type { CreateEmployeeSectionInput, EmployeeSectionFull } from '../model/types'
import { employeeSectionsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getEmployeeSections(): Promise<EmployeeSectionFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employee-sections`, {
			cache: 'no-store',
		})
		if (!response.ok) throw new Error('Не удалось загрузить разделы')
		return readJson(response)
	}

	return [...employeeSectionsMock].sort((a, b) =>
		a.name.localeCompare(b.name, 'ru'),
	)
}

export async function createEmployeeSection(
	input: CreateEmployeeSectionInput,
): Promise<EmployeeSectionFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employee-sections`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (response.status === 409) {
			throw new Error('Такой раздел уже есть')
		}
		if (!response.ok) throw new Error('Не удалось создать раздел')
		return readJson(response)
	}

	const name = input.name.trim()
	if (!name) throw new Error('Укажите название раздела')

	const exists = employeeSectionsMock.some(
		item => item.name.toLowerCase() === name.toLowerCase(),
	)
	if (exists) throw new Error('Такой раздел уже есть')

	const section: EmployeeSectionFull = {
		id: `section-${Date.now()}`,
		name,
	}
	employeeSectionsMock.push(section)
	return section
}
