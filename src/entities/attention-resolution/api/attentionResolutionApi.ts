/**
 * API отметок о решённых проблемах с пропусками подряд.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET    /attention-resolutions
 *   GET    /attention-resolutions?studentId=...
 *   POST   /attention-resolutions
 */

import type {
	AttentionResolutionFull,
	CreateAttentionResolutionInput,
} from '../model/types'
import { attentionResolutionsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetAttentionResolutionsParams = {
	studentId?: string
}

function todayIso(): string {
	return new Date().toISOString()
}

function buildQuery(params: GetAttentionResolutionsParams): string {
	const search = new URLSearchParams()
	if (params.studentId) search.set('studentId', params.studentId)
	const query = search.toString()
	return query ? `?${query}` : ''
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

export async function getAttentionResolutions(
	params: GetAttentionResolutionsParams = {},
): Promise<AttentionResolutionFull[]> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/attention-resolutions${buildQuery(params)}`,
			{ cache: 'no-store' },
		)
		if (!response.ok) throw new Error('Не удалось загрузить отметки о решённых проблемах')
		return readJson(response)
	}

	const records = params.studentId
		? attentionResolutionsMock.filter(item => item.studentId === params.studentId)
		: attentionResolutionsMock

	return [...records].sort((a, b) => b.resolvedAt.localeCompare(a.resolvedAt))
}

/** Последняя отметка по студенту — записи уже отсортированы по убыванию даты. */
export async function getLatestAttentionResolution(
	studentId: string,
): Promise<AttentionResolutionFull | null> {
	const resolutions = await getAttentionResolutions({ studentId })
	return resolutions[0] ?? null
}

export async function createAttentionResolution(
	input: CreateAttentionResolutionInput,
): Promise<AttentionResolutionFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/attention-resolutions`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось сохранить отметку о решении')
		return readJson(response)
	}

	const record: AttentionResolutionFull = {
		id: `attres-${Date.now()}`,
		resolvedAt: todayIso(),
		...input,
	}
	attentionResolutionsMock.unshift(record)
	return record
}
