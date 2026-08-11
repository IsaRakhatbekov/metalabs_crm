/**
 * API анонимных отзывов про ментора/саппорта.
 * Когда есть NEXT_PUBLIC_API_URL:
 *   GET  /mentor-feedback?groupId=...   — реальный бэк ОБЯЗАН не отдавать studentId в ответе
 *   POST /mentor-feedback
 */

import type {
	CreateMentorFeedbackInput,
	MentorFeedbackFull,
	MentorFeedbackListItem,
} from '../model/types'
import { mentorFeedbackMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetMentorFeedbackParams = {
	groupId?: string
}

function nowIso(): string {
	return new Date().toISOString()
}

function toListItem(record: MentorFeedbackFull): MentorFeedbackListItem {
	return {
		id: record.id,
		groupId: record.groupId,
		targetRole: record.targetRole,
		targetId: record.targetId,
		category: record.category,
		comment: record.comment,
		createdAt: record.createdAt,
	}
}

function buildQuery(params: GetMentorFeedbackParams): string {
	const search = new URLSearchParams()
	if (params.groupId) search.set('groupId', params.groupId)
	const query = search.toString()
	return query ? `?${query}` : ''
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

/** Список отзывов БЕЗ studentId — единственный способ прочитать эту сущность извне. */
export async function getMentorFeedback(
	params: GetMentorFeedbackParams = {},
): Promise<MentorFeedbackListItem[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/mentor-feedback${buildQuery(params)}`, {
			cache: 'no-store',
		})
		if (!response.ok) throw new Error('Не удалось загрузить отзывы')
		return readJson(response)
	}

	const records = params.groupId
		? mentorFeedbackMock.filter(item => item.groupId === params.groupId)
		: mentorFeedbackMock

	return [...records]
		.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
		.map(toListItem)
}

export async function createMentorFeedback(
	input: CreateMentorFeedbackInput,
): Promise<void> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/mentor-feedback`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})
		if (!response.ok) throw new Error('Не удалось отправить отзыв')
		return
	}

	const record: MentorFeedbackFull = {
		id: `mfb-${Date.now()}`,
		createdAt: nowIso(),
		...input,
	}
	mentorFeedbackMock.unshift(record)
}
