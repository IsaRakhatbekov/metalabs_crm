/**
 * API уроков: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL — все методы ходят на бэк.
 * Пути:
 *   GET  /lessons
 *   GET  /lessons?groupId=&date=
 *   GET  /lessons/:id
 *   POST /lessons
 *   PATCH /lessons/:id
 *   PUT  /lessons/:id/attendance  — сохранить посещаемость
 */

import type {
	CreateLessonInput,
	LessonAttendance,
	LessonFull,
	UpdateLessonInput,
} from '../model/types'
import { lessonsMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

export type GetLessonsParams = {
	groupId?: string
	date?: string
}

function buildQuery(params: GetLessonsParams): string {
	const search = new URLSearchParams()

	if (params.groupId) search.set('groupId', params.groupId)
	if (params.date) search.set('date', params.date)

	const query = search.toString()
	return query ? `?${query}` : ''
}

function filterLessons(params: GetLessonsParams): LessonFull[] {
	return lessonsMock.filter(lesson => {
		if (params.groupId && lesson.groupId !== params.groupId) return false
		if (params.date && lesson.date !== params.date) return false
		return true
	})
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

/** Пока нет NEXT_PUBLIC_API_URL — моки. Когда бэк готов — прописать URL в .env */

export async function getLessons(
	params: GetLessonsParams = {},
): Promise<LessonFull[]> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/lessons${buildQuery(params)}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) {
			throw new Error('Не удалось загрузить уроки')
		}

		return readJson(response)
	}

	return filterLessons(params)
}

export async function getLessonsByGroupId(
	groupId: string,
): Promise<LessonFull[]> {
	return getLessons({ groupId })
}

export async function getLessonById(id: string): Promise<LessonFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/lessons/${id}`, {
			cache: 'no-store',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось загрузить урок')
		}

		return readJson(response)
	}

	return lessonsMock.find(lesson => lesson.id === id) ?? null
}

/** Саппорт/ментор создаёт урок в группе. */
export async function createLesson(
	input: CreateLessonInput,
): Promise<LessonFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/lessons`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (!response.ok) {
			throw new Error('Не удалось создать урок')
		}

		return readJson(response)
	}

	const now = new Date()
	const createdAt = [
		now.getFullYear(),
		'-',
		String(now.getMonth() + 1).padStart(2, '0'),
		'-',
		String(now.getDate()).padStart(2, '0'),
		'T',
		String(now.getHours()).padStart(2, '0'),
		':',
		String(now.getMinutes()).padStart(2, '0'),
		':',
		String(now.getSeconds()).padStart(2, '0'),
	].join('')

	const lesson: LessonFull = {
		id: `${input.groupId}-lesson-${Date.now()}`,
		...input,
		createdAt,
	}

	lessonsMock.push(lesson)
	return lesson
}

/** Саппорт/ментор редактирует урок (тема, запись, материалы и т.д.). */
export async function updateLesson(
	id: string,
	input: UpdateLessonInput,
): Promise<LessonFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/lessons/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось обновить урок')
		}

		return readJson(response)
	}

	const index = lessonsMock.findIndex(lesson => lesson.id === id)

	if (index === -1) {
		return null
	}

	const updated: LessonFull = {
		...lessonsMock[index],
		...input,
	}

	lessonsMock[index] = updated
	return updated
}

/** Саппорт/ментор сохраняет посещаемость урока. */
export async function updateLessonAttendance(
	id: string,
	attendance: LessonAttendance[],
): Promise<LessonFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/lessons/${id}/attendance`, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attendance }),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось сохранить посещаемость')
		}

		return readJson(response)
	}

	const index = lessonsMock.findIndex(lesson => lesson.id === id)

	if (index === -1) {
		return null
	}

	const updated: LessonFull = {
		...lessonsMock[index],
		attendance,
	}

	lessonsMock[index] = updated
	return updated
}
