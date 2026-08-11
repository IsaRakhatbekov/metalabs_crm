/**
 * API задач менеджера для СММ-специалиста.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET   /marketing-tasks
 *   POST  /marketing-tasks
 *   PATCH /marketing-tasks/:id
 */

import type { CreateMarketingTaskInput, MarketingTaskFull } from '../model/types'
import { marketingTasksMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

function nowIso(): string {
	return new Date().toISOString()
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getMarketingTasks(): Promise<MarketingTaskFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-tasks`, { cache: 'no-store' })
		if (!response.ok) throw new Error('Не удалось загрузить задачи')
		return readJson(response)
	}

	return [...marketingTasksMock].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function createMarketingTask(
	input: CreateMarketingTaskInput,
): Promise<MarketingTaskFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-tasks`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось создать задачу')
		return readJson(response)
	}

	const record: MarketingTaskFull = {
		id: `mtask-${Date.now()}`,
		createdAt: nowIso(),
		status: 'todo',
		completedAt: null,
		...input,
	}
	marketingTasksMock.unshift(record)
	return record
}

export async function completeMarketingTask(id: string): Promise<MarketingTaskFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-tasks/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ status: 'done', completedAt: nowIso() }),
		})
		if (!response.ok) throw new Error('Не удалось обновить задачу')
		return readJson(response)
	}

	const task = marketingTasksMock.find(item => item.id === id)
	if (!task) return null
	task.status = 'done'
	task.completedAt = nowIso()
	return task
}
