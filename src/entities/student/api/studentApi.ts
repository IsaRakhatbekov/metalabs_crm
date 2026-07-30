import { groupsMock } from '@/entities/group'
import { homeworksMock } from '@/entities/homework'
import { lessonsMock } from '@/entities/lesson'
import { paymentsMock } from '@/entities/payment'
import type {
	CreateStudentInput,
	StudentFull,
	StudentStatus,
	UpdateStudentInput,
} from '../model/types'
import { studentsMock } from './mocks'

/**
 * API студентов: моки или бэк.
 * Когда есть NEXT_PUBLIC_API_URL — методы ходят на бэк.
 *
 * Пути:
 *   GET    /students
 *   GET    /students?groupId=
 *   GET    /students/:id
 *   POST   /students
 *   PATCH  /students/:id
 *   DELETE /students/:id
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL

async function readJson<T>(response: Response): Promise<T> {
	return response.json() as Promise<T>
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

/**
 * Дата смены статуса:
 * - active → null
 * - переход в completed / expelled → сегодня
 * - явный statusChangedAt в input важнее автологики
 */
function resolveStatusChangedAt(
	previous: StudentFull,
	input: UpdateStudentInput,
): string | null {
	if (input.statusChangedAt !== undefined) {
		return input.statusChangedAt
	}

	const nextStatus: StudentStatus = input.status ?? previous.status

	if (nextStatus === previous.status) {
		return previous.statusChangedAt
	}

	if (nextStatus === 'active') {
		return null
	}

	return todayValue()
}

export async function getStudents(groupId?: string): Promise<StudentFull[]> {
	if (API_BASE) {
		const query = groupId ? `?groupId=${encodeURIComponent(groupId)}` : ''
		const response = await fetch(`${API_BASE}/students${query}`, {
			cache: 'no-store',
		})

		if (!response.ok) {
			throw new Error('Не удалось загрузить студентов')
		}

		return readJson(response)
	}

	if (!groupId) {
		return studentsMock
	}

	return studentsMock.filter(student => student.groupId === groupId)
}

export async function getStudentById(id: string): Promise<StudentFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/students/${id}`, {
			cache: 'no-store',
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось загрузить студента')
		}

		return readJson(response)
	}

	return studentsMock.find(student => student.id === id) ?? null
}

export async function createStudent(
	input: CreateStudentInput,
): Promise<StudentFull> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/students`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (!response.ok) {
			throw new Error('Не удалось создать студента')
		}

		return readJson(response)
	}

	const student: StudentFull = {
		id: `user-st-${Date.now()}`,
		...input,
		enrolledAt: todayValue(),
		statusChangedAt: null,
	}

	studentsMock.push(student)
	syncStudentInGroups(student)

	return student
}

export async function updateStudent(
	id: string,
	input: UpdateStudentInput,
): Promise<StudentFull | null> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/students/${id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input),
		})

		if (response.status === 404) {
			return null
		}

		if (!response.ok) {
			throw new Error('Не удалось обновить студента')
		}

		return readJson(response)
	}

	const index = studentsMock.findIndex(student => student.id === id)

	if (index === -1) {
		return null
	}

	const previous = studentsMock[index]
	const updated: StudentFull = {
		...previous,
		...input,
		parentContacts: {
			...previous.parentContacts,
			...input.parentContacts,
		},
		statusChangedAt: resolveStatusChangedAt(previous, input),
	}

	studentsMock[index] = updated
	syncStudentInGroups(updated)

	return updated
}

/**
 * Hard delete: помимо самой записи студента чистим все ссылки на его id
 * в других сущностях (группа, оплата, ДЗ, посещаемость) — иначе они остаются
 * висячими и в таблицах вида «Должники» вместо имени показывается голый id.
 */
export async function deleteStudent(id: string): Promise<boolean> {
	if (API_BASE) {
		const response = await fetch(`${API_BASE}/students/${id}`, {
			method: 'DELETE',
		})

		if (response.status === 404) {
			return false
		}

		if (!response.ok) {
			throw new Error('Не удалось удалить студента')
		}

		return true
	}

	const index = studentsMock.findIndex(student => student.id === id)

	if (index === -1) {
		return false
	}

	const [removed] = studentsMock.splice(index, 1)

	for (const group of groupsMock) {
		group.students = group.students.filter(student => student.id !== id)
	}

	const paymentIndex = paymentsMock.findIndex(
		payment => payment.studentId === id,
	)
	if (paymentIndex !== -1) {
		paymentsMock.splice(paymentIndex, 1)
	}

	for (const homework of homeworksMock) {
		homework.submissions = homework.submissions.filter(
			submission => submission.studentId !== id,
		)
		if (homework.assignedStudentIds) {
			homework.assignedStudentIds = homework.assignedStudentIds.filter(
				studentId => studentId !== id,
			)
		}
	}

	for (const lesson of lessonsMock) {
		lesson.attendance = lesson.attendance.filter(
			record => record.studentId !== id,
		)
	}

	return Boolean(removed)
}

/** Держим состав групп в моках согласованным при смене имени / группы. */
function syncStudentInGroups(updated: StudentFull) {
	const member = { id: updated.id, name: updated.fullName }

	for (const group of groupsMock) {
		group.students = group.students.filter(student => student.id !== updated.id)
	}

	const targetGroup = groupsMock.find(group => group.id === updated.groupId)

	if (targetGroup) {
		targetGroup.students.push(member)
	}
}
