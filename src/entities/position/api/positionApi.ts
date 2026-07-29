/**
 * API должностей.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET  /positions
 *   POST /positions
 */

import type { CreatePositionInput, PositionFull } from '../model/types'
import { positionsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getPositions(): Promise<PositionFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/positions`, {
			cache: 'no-store',
		})
		if (!response.ok) throw new Error('Не удалось загрузить должности')
		return readJson(response)
	}

	return [...positionsMock].sort((a, b) =>
		a.name.localeCompare(b.name, 'ru'),
	)
}

export async function getPositionById(
	id: string,
): Promise<PositionFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/positions/${id}`, {
			cache: 'no-store',
		})
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось загрузить должность')
		return readJson(response)
	}

	return positionsMock.find(item => item.id === id) ?? null
}

export async function createPosition(
	input: CreatePositionInput,
): Promise<PositionFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/positions`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (response.status === 409) {
			throw new Error('Такая должность уже есть')
		}
		if (!response.ok) throw new Error('Не удалось создать должность')
		return readJson(response)
	}

	const name = input.name.trim()
	if (!name) throw new Error('Укажите должность')

	const exists = positionsMock.some(
		item => item.name.toLowerCase() === name.toLowerCase(),
	)
	if (exists) throw new Error('Такая должность уже есть')

	const position: PositionFull = {
		id: `pos-${Date.now()}`,
		name,
		systemRole: null,
	}
	positionsMock.push(position)
	return position
}
