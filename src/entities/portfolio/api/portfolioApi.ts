/**
 * API портфолио: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL — все методы ходят на бэк.
 * Пути:
 *   GET    /portfolios
 *   GET    /portfolios?studentId=&groupId=&status=
 *   GET    /portfolios/:id
 *   POST   /portfolios
 *   PATCH  /portfolios/:id
 *   DELETE /portfolios/:id
 *   POST   /portfolios/:id/submit   — черновик → на модерацию
 *   POST   /portfolios/:id/publish  — модерация → опубликовано
 *   POST   /portfolios/:id/reject   — модерация → отклонено
 */

import type {
	CreatePortfolioInput,
	PortfolioFull,
	PortfolioStatus,
	UpdatePortfolioInput,
} from '../model/types'
import { portfoliosMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetPortfoliosParams = {
	studentId?: string
	groupId?: string
	status?: PortfolioStatus
}

export type RejectPortfolioInput = {
	reason: string
}

function nowIso(): string {
	return new Date().toISOString()
}

function buildQuery(params: GetPortfoliosParams): string {
	const search = new URLSearchParams()

	if (params.studentId) search.set('studentId', params.studentId)
	if (params.groupId) search.set('groupId', params.groupId)
	if (params.status) search.set('status', params.status)

	const query = search.toString()
	return query ? `?${query}` : ''
}

function filterPortfolios(params: GetPortfoliosParams): PortfolioFull[] {
	return portfoliosMock.filter(item => {
		if (params.studentId && item.studentId !== params.studentId) return false
		if (params.groupId && item.groupId !== params.groupId) return false
		if (params.status && item.status !== params.status) return false
		return true
	})
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

/** Пока нет NEXT_PUBLIC_API_URL — моки. Когда бэк готов — прописать URL в .env */

export async function getPortfolios(
	params: GetPortfoliosParams = {},
): Promise<PortfolioFull[]> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/portfolios${buildQuery(params)}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) {
			throw new Error('Не удалось загрузить портфолио')
		}

		return readJson(response)
	}

	return filterPortfolios(params)
}

export async function getPortfolioById(
	id: string,
): Promise<PortfolioFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/portfolios/${id}`, {
			cache: 'no-store',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось загрузить карточку портфолио')
		}

		return readJson(response)
	}

	return portfoliosMock.find(item => item.id === id) ?? null
}

export async function createPortfolio(
	input: CreatePortfolioInput,
): Promise<PortfolioFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/portfolios`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (!response.ok) {
			throw new Error('Не удалось создать карточку портфолио')
		}

		return readJson(response)
	}

	const now = nowIso()
	const portfolio: PortfolioFull = {
		id: `portfolio-${Date.now()}`,
		...input,
		status: 'draft',
		rejectReason: null,
		createdAt: now,
		updatedAt: now,
		publishedAt: null,
	}

	portfoliosMock.push(portfolio)
	return portfolio
}

export async function updatePortfolio(
	id: string,
	input: UpdatePortfolioInput,
): Promise<PortfolioFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/portfolios/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось обновить карточку портфолио')
		}

		return readJson(response)
	}

	const index = portfoliosMock.findIndex(item => item.id === id)

	if (index === -1) {
		return null
	}

	const previous = portfoliosMock[index]
	const updated: PortfolioFull = {
		...previous,
		...input,
		links: {
			...previous.links,
			...input.links,
		},
		updatedAt: nowIso(),
	}

	portfoliosMock[index] = updated
	return updated
}

export async function deletePortfolio(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/portfolios/${id}`, {
			method: 'DELETE',
		})

		if (response.status === 404) {
			return false
		}

		if (!response.ok) {
			throw new Error('Не удалось удалить карточку портфолио')
		}

		return true
	}

	const index = portfoliosMock.findIndex(item => item.id === id)

	if (index === -1) {
		return false
	}

	portfoliosMock.splice(index, 1)
	return true
}

/** Студент отправляет черновик на модерацию. */
export async function submitPortfolio(
	id: string,
): Promise<PortfolioFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/portfolios/${id}/submit`, {
			method: 'POST',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось отправить портфолио на модерацию')
		}

		return readJson(response)
	}

	const index = portfoliosMock.findIndex(item => item.id === id)

	if (index === -1) {
		return null
	}

	const previous = portfoliosMock[index]

	if (previous.status !== 'draft' && previous.status !== 'rejected') {
		throw new Error('На модерацию можно отправить только черновик или отклонённое')
	}

	const updated: PortfolioFull = {
		...previous,
		status: 'pending',
		rejectReason: null,
		updatedAt: nowIso(),
	}

	portfoliosMock[index] = updated
	return updated
}

/** Саппорт публикует карточку. */
export async function publishPortfolio(
	id: string,
): Promise<PortfolioFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/portfolios/${id}/publish`, {
			method: 'POST',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось опубликовать портфолио')
		}

		return readJson(response)
	}

	const index = portfoliosMock.findIndex(item => item.id === id)

	if (index === -1) {
		return null
	}

	const previous = portfoliosMock[index]

	if (previous.status !== 'pending') {
		throw new Error('Опубликовать можно только карточку на модерации')
	}

	const now = nowIso()
	const updated: PortfolioFull = {
		...previous,
		status: 'published',
		rejectReason: null,
		updatedAt: now,
		publishedAt: now,
	}

	portfoliosMock[index] = updated
	return updated
}

/** Саппорт отклоняет карточку. */
export async function rejectPortfolio(
	id: string,
	input: RejectPortfolioInput,
): Promise<PortfolioFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/portfolios/${id}/reject`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось отклонить портфолио')
		}

		return readJson(response)
	}

	const index = portfoliosMock.findIndex(item => item.id === id)

	if (index === -1) {
		return null
	}

	const previous = portfoliosMock[index]

	if (previous.status !== 'pending') {
		throw new Error('Отклонить можно только карточку на модерации')
	}

	const reason = input.reason.trim()

	if (!reason) {
		throw new Error('Укажите причину отклонения')
	}

	const updated: PortfolioFull = {
		...previous,
		status: 'rejected',
		rejectReason: reason,
		updatedAt: nowIso(),
		publishedAt: null,
	}

	portfoliosMock[index] = updated
	return updated
}
