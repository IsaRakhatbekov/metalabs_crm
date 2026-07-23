/**
 * API заявок ментор/саппорт.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET    /staff-applications?status=
 *   POST   /staff-applications
 *   PATCH  /staff-applications/:id
 */

import type {
	CreateStaffApplicationInput,
	StaffApplication,
	StaffApplicationStatus,
} from '../model/types'
import { staffApplicationsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

function nowIso(): string {
	const now = new Date()
	const y = now.getFullYear()
	const mo = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	const h = String(now.getHours()).padStart(2, '0')
	const mi = String(now.getMinutes()).padStart(2, '0')
	const s = String(now.getSeconds()).padStart(2, '0')
	return `${y}-${mo}-${d}T${h}:${mi}:${s}`
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getStaffApplications(
	status?: StaffApplicationStatus,
): Promise<StaffApplication[]> {
	if (API_BASE) {
		const query = status ? `?status=${encodeURIComponent(status)}` : ''
		const response = await fetch(`${API_BASE}/staff-applications${query}`, {
			cache: 'no-store',
		})

		if (!response.ok) throw new Error('Не удалось загрузить заявки')
		return readJson(response)
	}

	if (!status) return [...staffApplicationsMock]
	return staffApplicationsMock.filter(item => item.status === status)
}

export async function getStaffApplicationById(
	id: string,
): Promise<StaffApplication | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/staff-applications/${id}`, {
			cache: 'no-store',
		})
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось загрузить заявку')
		return readJson(response)
	}

	return staffApplicationsMock.find(item => item.id === id) ?? null
}

export async function createStaffApplication(
	input: CreateStaffApplicationInput,
): Promise<StaffApplication> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/staff-applications`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (!response.ok) throw new Error('Не удалось создать заявку')
		return readJson(response)
	}

	const application: StaffApplication = {
		id: `app-${Date.now()}`,
		...input,
		status: 'pending',
		createdAt: nowIso(),
		reviewedAt: null,
		reviewedByUserId: null,
	}

	staffApplicationsMock.push(application)
	return application
}

export async function updateStaffApplication(
	id: string,
	input: Partial<
		Pick<StaffApplication, 'status' | 'reviewedAt' | 'reviewedByUserId'>
	>,
): Promise<StaffApplication | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/staff-applications/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось обновить заявку')
		return readJson(response)
	}

	const index = staffApplicationsMock.findIndex(item => item.id === id)
	if (index === -1) return null

	const updated: StaffApplication = {
		...staffApplicationsMock[index],
		...input,
	}
	staffApplicationsMock[index] = updated
	return updated
}
