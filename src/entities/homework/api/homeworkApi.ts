/**
 * API домашних заданий: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL — все методы ходят на бэк.
 * Пути: /homeworks, /homeworks/:id, /homeworks/:id/submit|review|return
 */

import type {
	CreateHomeworkInput,
	HomeworkAttempt,
	HomeworkFull,
	HomeworkSubmission,
	ReviewHomeworkInput,
	ReturnHomeworkInput,
	SubmitHomeworkInput,
	UpdateHomeworkInput,
} from '../model/types'
import { homeworksMock } from './mocks'

const API_BASE = process.env.NEXT_PUBLIC_API_URL

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function emptySubmission(studentId: string): HomeworkSubmission {
	return {
		studentId,
		status: 'not_submitted',
		code: null,
		submittedAt: null,
		score: null,
		feedback: null,
		reviewedAt: null,
		reviewedBy: null,
		attempts: [],
	}
}

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

/** Пока нет NEXT_PUBLIC_API_URL — моки. Когда бэк готов — прописать URL в .env */

export async function getHomeworks(): Promise<HomeworkFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks`, {
			cache: 'no-store',
		})

		if (!response.ok) {
			throw new Error('Не удалось загрузить домашние задания')
		}

		return readJson(response)
	}

	return homeworksMock
}

export async function getHomeworksByGroupId(
	groupId: string,
): Promise<HomeworkFull[]> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks?groupId=${groupId}`, {
			cache: 'no-store',
		})

		if (!response.ok) {
			throw new Error('Не удалось загрузить домашние задания группы')
		}

		return readJson(response)
	}

	return homeworksMock.filter(homework => homework.groupId === groupId)
}

export async function getHomeworkByLessonId(
	lessonId: string,
): Promise<HomeworkFull | null> {
	if (API_BASE) {
		const response = await fetch(
			`${API_BASE}/homeworks?lessonId=${lessonId}`,
			{ cache: 'no-store' },
		)

		if (!response.ok) {
			throw new Error('Не удалось загрузить домашнее задание урока')
		}

		const homeworks = await readJson<HomeworkFull[]>(response)
		return homeworks[0] ?? null
	}

	return (
		homeworksMock.find(homework => homework.lessonId === lessonId) ?? null
	)
}

export async function getHomeworkById(
	id: string,
): Promise<HomeworkFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks/${id}`, {
			cache: 'no-store',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось загрузить домашнее задание')
		}

		return readJson(response)
	}

	return homeworksMock.find(homework => homework.id === id) ?? null
}

export async function createHomework(
	input: CreateHomeworkInput,
): Promise<HomeworkFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (!response.ok) {
			throw new Error('Не удалось создать домашнее задание')
		}

		return readJson(response)
	}

	const now = todayValue()
	const homework: HomeworkFull = {
		id: `hw-${Date.now()}`,
		...input,
		images: input.images ?? [],
		createdAt: now,
		updatedAt: now,
		aiDraft: null,
		submissions: [],
	}

	homeworksMock.push(homework)
	return homework
}

export async function updateHomework(
	id: string,
	input: UpdateHomeworkInput,
): Promise<HomeworkFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось обновить домашнее задание')
		}

		return readJson(response)
	}

	const index = homeworksMock.findIndex(homework => homework.id === id)

	if (index === -1) {
		return null
	}

	const previous = homeworksMock[index]
	const updated: HomeworkFull = {
		...previous,
		...input,
		updatedAt: todayValue(),
	}

	homeworksMock[index] = updated
	return updated
}

export async function deleteHomework(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks/${id}`, {
			method: 'DELETE',
		})

		if (response.status === 404) {
			return false
		}

		if (!response.ok) {
			throw new Error('Не удалось удалить домашнее задание')
		}

		return true
	}

	const index = homeworksMock.findIndex(homework => homework.id === id)

	if (index === -1) {
		return false
	}

	homeworksMock.splice(index, 1)
	return true
}

/** Студент сдаёт код. */
export async function submitHomework(
	id: string,
	input: SubmitHomeworkInput,
): Promise<HomeworkFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks/${id}/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось отправить домашнее задание')
		}

		return readJson(response)
	}

	const index = homeworksMock.findIndex(homework => homework.id === id)

	if (index === -1) {
		return null
	}

	const homework = homeworksMock[index]
	const code = input.code
	const isEmpty =
		!code.html.trim() && !code.css.trim() && !code.js.trim()

	if (isEmpty) {
		throw new Error('Код не может быть пустым')
	}

	let submission = homework.submissions.find(
		item => item.studentId === input.studentId,
	)

	if (!submission) {
		submission = emptySubmission(input.studentId)
		homework.submissions.push(submission)
	}

	if (submission.status === 'accepted') {
		throw new Error('Работа уже принята, повторная сдача недоступна')
	}

	const submittedAt = todayValue()

	if (submission.status === 'on_review' && submission.attempts.length > 0) {
		const current = submission.attempts[submission.attempts.length - 1]
		current.code = code
		current.submittedAt = submittedAt
		submission.code = code
		submission.submittedAt = submittedAt
	} else {
		const version = submission.attempts.length + 1
		const attempt: HomeworkAttempt = {
			version,
			code,
			submittedAt,
			status: 'on_review',
			feedback: null,
			score: null,
			reviewedAt: null,
			reviewedBy: null,
		}

		submission.attempts.push(attempt)
		submission.status = 'on_review'
		submission.code = code
		submission.submittedAt = submittedAt
		submission.score = null
		submission.feedback = null
		submission.reviewedAt = null
		submission.reviewedBy = null
	}

	homework.updatedAt = submittedAt
	homeworksMock[index] = homework
	return homework
}

/** Ментор/саппорт принимает работу. */
export async function reviewHomework(
	id: string,
	input: ReviewHomeworkInput,
): Promise<HomeworkFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks/${id}/review`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось принять домашнее задание')
		}

		return readJson(response)
	}

	const index = homeworksMock.findIndex(homework => homework.id === id)

	if (index === -1) {
		return null
	}

	const homework = homeworksMock[index]
	const submission = homework.submissions.find(
		item => item.studentId === input.studentId,
	)

	if (!submission || submission.status !== 'on_review') {
		throw new Error('На проверке нет сдачи этого студента')
	}

	const reviewedAt = todayValue()
	const current = submission.attempts[submission.attempts.length - 1]

	if (current) {
		current.status = 'accepted'
		current.feedback = input.feedback
		current.score = input.score
		current.reviewedAt = reviewedAt
		current.reviewedBy = input.reviewedBy
	}

	submission.status = 'accepted'
	submission.feedback = input.feedback
	submission.score = input.score
	submission.reviewedAt = reviewedAt
	submission.reviewedBy = input.reviewedBy

	homework.updatedAt = reviewedAt
	homeworksMock[index] = homework
	return homework
}

/** Ментор/саппорт возвращает работу на доработку. */
export async function returnHomework(
	id: string,
	input: ReturnHomeworkInput,
): Promise<HomeworkFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/homeworks/${id}/return`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось вернуть домашнее задание')
		}

		return readJson(response)
	}

	const index = homeworksMock.findIndex(homework => homework.id === id)

	if (index === -1) {
		return null
	}

	const homework = homeworksMock[index]
	const submission = homework.submissions.find(
		item => item.studentId === input.studentId,
	)

	if (!submission || submission.status !== 'on_review') {
		throw new Error('На проверке нет сдачи этого студента')
	}

	const reviewedAt = todayValue()
	const current = submission.attempts[submission.attempts.length - 1]

	if (current) {
		current.status = 'returned'
		current.feedback = input.feedback
		current.score = null
		current.reviewedAt = reviewedAt
		current.reviewedBy = input.reviewedBy
	}

	submission.status = 'returned'
	submission.feedback = input.feedback
	submission.score = null
	submission.reviewedAt = reviewedAt
	submission.reviewedBy = input.reviewedBy

	homework.updatedAt = reviewedAt
	homeworksMock[index] = homework
	return homework
}
