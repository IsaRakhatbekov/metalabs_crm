/**
 * API чек-инов сотрудников.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET  /employee-checkins
 *   GET  /employee-checkins?employeeId=&date=
 *   POST /employee-checkins
 */

import type { CreateEmployeeCheckInInput, EmployeeCheckInFull } from '../model/types'
import { employeeCheckInsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetEmployeeCheckInsParams = {
	employeeId?: string
	date?: string
}

function buildQuery(params: GetEmployeeCheckInsParams): string {
	const search = new URLSearchParams()
	if (params.employeeId) search.set('employeeId', params.employeeId)
	if (params.date) search.set('date', params.date)
	const query = search.toString()
	return query ? `?${query}` : ''
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getEmployeeCheckIns(
	params: GetEmployeeCheckInsParams = {},
): Promise<EmployeeCheckInFull[]> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employee-checkins${buildQuery(params)}`,
			{ cache: 'no-store' },
		)
		if (!response.ok) throw new Error('Не удалось загрузить чек-ины')
		return readJson(response)
	}

	const records = employeeCheckInsMock.filter(record => {
		if (params.employeeId && record.employeeId !== params.employeeId) return false
		if (params.date && record.date !== params.date) return false
		return true
	})

	return [...records].sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
}

export async function createEmployeeCheckIn(
	input: CreateEmployeeCheckInInput,
): Promise<EmployeeCheckInFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employee-checkins`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось сохранить чек-ин')
		return readJson(response)
	}

	const record: EmployeeCheckInFull = {
		id: `checkin-${Date.now()}`,
		...input,
	}
	employeeCheckInsMock.unshift(record)
	return record
}
