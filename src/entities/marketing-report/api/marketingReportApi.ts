/**
 * API отчётов СММ.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET  /marketing-reports
 *   GET  /marketing-reports/:id
 *   POST /marketing-reports
 *   PATCH /marketing-reports/:id  (комментарий директора)
 */

import type { MarketingReportFull } from '../model/types'
import { marketingReportsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

function nowIso(): string {
	return new Date().toISOString()
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getMarketingReports(): Promise<MarketingReportFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-reports`, { cache: 'no-store' })
		if (!response.ok) throw new Error('Не удалось загрузить отчёты')
		return readJson(response)
	}

	return [...marketingReportsMock].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

export async function getMarketingReportById(
	id: string,
): Promise<MarketingReportFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-reports/${id}`, { cache: 'no-store' })
		if (response.status === 404) return null
		if (!response.ok) throw new Error('Не удалось загрузить отчёт')
		return readJson(response)
	}

	return marketingReportsMock.find(report => report.id === id) ?? null
}

export async function createMarketingReport(
	input: Omit<MarketingReportFull, 'id' | 'createdAt' | 'submittedAt'>,
): Promise<MarketingReportFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-reports`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось отправить отчёт')
		return readJson(response)
	}

	const now = nowIso()
	const record: MarketingReportFull = {
		id: `mrep-${Date.now()}`,
		createdAt: now,
		submittedAt: now,
		...input,
	}
	marketingReportsMock.unshift(record)
	return record
}

export async function setMarketingReportDirectorComment(
	id: string,
	comment: string,
): Promise<MarketingReportFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/marketing-reports/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ directorComment: comment }),
		})
		if (!response.ok) throw new Error('Не удалось сохранить комментарий')
		return readJson(response)
	}

	const report = marketingReportsMock.find(item => item.id === id)
	if (!report) return null
	report.directorComment = comment
	return report
}
