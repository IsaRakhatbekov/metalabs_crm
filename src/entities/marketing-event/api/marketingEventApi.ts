/**
 * API событий компании.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET  /marketing-events
 *   POST /marketing-events
 */

import type { CreateMarketingEventInput, MarketingEventFull } from '../model/types'
import { marketingEventsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

function nowIso(): string {
	return new Date().toISOString()
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getMarketingEvents(): Promise<MarketingEventFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-events`, { cache: 'no-store' })
		if (!response.ok) throw new Error('Не удалось загрузить события')
		return readJson(response)
	}

	return [...marketingEventsMock].sort((a, b) => a.date.localeCompare(b.date))
}

export async function createMarketingEvent(
	input: CreateMarketingEventInput,
): Promise<MarketingEventFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-events`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось создать событие')
		return readJson(response)
	}

	const record: MarketingEventFull = {
		id: `mevt-${Date.now()}`,
		createdAt: nowIso(),
		...input,
	}
	marketingEventsMock.unshift(record)
	return record
}
