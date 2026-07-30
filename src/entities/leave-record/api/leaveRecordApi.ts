/**
 * API записей ухода.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET    /leave-records
 *   GET    /leave-records?targetType=student|employee
 *   POST   /leave-records
 */

import type { CreateLeaveRecordInput, LeaveRecordFull, LeaveTargetType } from '../model/types'
import { leaveRecordsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetLeaveRecordsParams = {
	targetType?: LeaveTargetType
}

function todayIso(): string {
	return new Date().toISOString()
}

function buildQuery(params: GetLeaveRecordsParams): string {
	const search = new URLSearchParams()
	if (params.targetType) search.set('targetType', params.targetType)
	const query = search.toString()
	return query ? `?${query}` : ''
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getLeaveRecords(
	params: GetLeaveRecordsParams = {},
): Promise<LeaveRecordFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/leave-records${buildQuery(params)}`, {
			cache: 'no-store',
		})
		if (!response.ok) throw new Error('Не удалось загрузить записи ухода')
		return readJson(response)
	}

	const records = params.targetType
		? leaveRecordsMock.filter(record => record.targetType === params.targetType)
		: leaveRecordsMock

	return [...records].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
}

export async function getLeaveRecordByTargetId(
	targetType: LeaveTargetType,
	targetId: string,
): Promise<LeaveRecordFull | null> {
	const records = await getLeaveRecords({ targetType })
	return records.find(record => record.targetId === targetId) ?? null
}

export async function createLeaveRecord(
	input: CreateLeaveRecordInput,
): Promise<LeaveRecordFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/leave-records`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось сохранить причину ухода')
		return readJson(response)
	}

	const record: LeaveRecordFull = {
		id: `leave-${Date.now()}`,
		recordedAt: todayIso(),
		...input,
	}
	leaveRecordsMock.unshift(record)
	return record
}
