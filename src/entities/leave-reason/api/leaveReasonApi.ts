/**
 * API причин ухода.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET    /leave-reasons
 *   POST   /leave-reasons
 *   PATCH  /leave-reasons/:id
 *   DELETE /leave-reasons/:id
 */

import type {
	CreateLeaveReasonInput,
	LeaveReasonFull,
	UpdateLeaveReasonInput,
} from '../model/types'
import { leaveReasonsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getLeaveReasons(): Promise<LeaveReasonFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/leave-reasons`, {
			cache: 'no-store',
		})
		if (!response.ok) throw new Error('Не удалось загрузить причины ухода')
		return readJson(response)
	}

	return [...leaveReasonsMock]
}

export async function getLeaveReasonById(
	id: string,
): Promise<LeaveReasonFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/leave-reasons/${id}`, {
			cache: 'no-store',
		})
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось загрузить причину ухода')
		return readJson(response)
	}

	return leaveReasonsMock.find(item => item.id === id) ?? null
}

export async function createLeaveReason(
	input: CreateLeaveReasonInput,
): Promise<LeaveReasonFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/leave-reasons`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось создать причину ухода')
		return readJson(response)
	}

	const label = input.label.trim()
	if (!label) throw new Error('Укажите причину')

	const reason: LeaveReasonFull = {
		id: `reason-${Date.now()}`,
		label,
	}
	leaveReasonsMock.push(reason)
	return reason
}

export async function updateLeaveReason(
	id: string,
	input: UpdateLeaveReasonInput,
): Promise<LeaveReasonFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/leave-reasons/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось обновить причину ухода')
		return readJson(response)
	}

	const index = leaveReasonsMock.findIndex(item => item.id === id)
	if (index === -1) return null

	const updated: LeaveReasonFull = {
		...leaveReasonsMock[index],
		...(input.label !== undefined ? { label: input.label.trim() } : {}),
	}
	leaveReasonsMock[index] = updated
	return updated
}

export async function deleteLeaveReason(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/leave-reasons/${id}`, {
			method: 'DELETE',
		})
		if (response.status === 404) return false
		if (!response.ok) throw new Error('Не удалось удалить причину ухода')
		return true
	}

	const index = leaveReasonsMock.findIndex(item => item.id === id)
	if (index === -1) return false
	leaveReasonsMock.splice(index, 1)
	return true
}
