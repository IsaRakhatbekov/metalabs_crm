/**
 * API записей отсутствий/замен сотрудников.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET    /employee-attendance
 *   GET    /employee-attendance?employeeId=
 *   POST   /employee-attendance
 *   DELETE /employee-attendance/:id
 */

import type {
	AbsenceRecordFull,
	AbsenceType,
	CreateAbsenceRecordInput,
} from '../model/types'
import { absenceRecordsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetAbsenceRecordsParams = {
	employeeId?: string
	type?: AbsenceType
}

function todayIso(): string {
	return new Date().toISOString()
}

function buildQuery(params: GetAbsenceRecordsParams): string {
	const search = new URLSearchParams()
	if (params.employeeId) search.set('employeeId', params.employeeId)
	if (params.type) search.set('type', params.type)
	const query = search.toString()
	return query ? `?${query}` : ''
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getAbsenceRecords(
	params: GetAbsenceRecordsParams = {},
): Promise<AbsenceRecordFull[]> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/employee-attendance${buildQuery(params)}`,
			{ cache: 'no-store' },
		)
		if (!response.ok) throw new Error('Не удалось загрузить отсутствия')
		return readJson(response)
	}

	const records = absenceRecordsMock.filter(record => {
		if (params.employeeId && record.employeeId !== params.employeeId) return false
		if (params.type && record.type !== params.type) return false
		return true
	})

	return [...records].sort((a, b) => b.dateFrom.localeCompare(a.dateFrom))
}

export async function createAbsenceRecord(
	input: CreateAbsenceRecordInput,
): Promise<AbsenceRecordFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employee-attendance`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось сохранить запись')
		return readJson(response)
	}

	const record: AbsenceRecordFull = {
		id: `abs-${Date.now()}`,
		recordedAt: todayIso(),
		...input,
	}
	absenceRecordsMock.unshift(record)
	return record
}

export async function deleteAbsenceRecord(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/employee-attendance/${id}`, {
			method: 'DELETE',
		})
		if (response.status === 404) return false
		if (!response.ok) throw new Error('Не удалось удалить запись')
		return true
	}

	const index = absenceRecordsMock.findIndex(record => record.id === id)
	if (index === -1) return false
	absenceRecordsMock.splice(index, 1)
	return true
}
