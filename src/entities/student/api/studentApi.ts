/**
 * syncGroupMemberSnapshot импортируется напрямую из api/groupApi, а не из
 * барреля @/entities/group: тот баррель реэкспортирует UI-компоненты
 * (GroupCard и т.п.) с .scss-импортами, которые ломают потребителей вне
 * Next.js (например telegram-bot/) — тот же приём уже используется в
 * entities/group/api/mocks.ts и entities/employee/api/employeeApi.ts.
 */
import { syncGroupMemberSnapshot } from '@/entities/group/api/groupApi'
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
 *   GET    /students?groupId=&status=
 *   GET    /students/:id
 *   POST   /students
 *   PATCH  /students/:id
 *
 * Удаления (DELETE) нет — отчисление студента это PATCH {status:'expelled'}
 * (см. expelStudentAction), история (оплаты/ДЗ/посещаемость) не трогается.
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

export type GetStudentsParams = {
	groupId?: string
	status?: StudentStatus
}

/** Второй способ вызова — просто groupId строкой, для обратной совместимости. */
export async function getStudents(
	params: GetStudentsParams | string = {},
): Promise<StudentFull[]> {
	const { groupId, status }: GetStudentsParams =
		typeof params === 'string' ? { groupId: params } : params

	if (API_BASE) {
		const search = new URLSearchParams()
		if (groupId) search.set('groupId', groupId)
		if (status) search.set('status', status)
		const query = search.toString()

		const response = await fetch(`${API_BASE}/students${query ? `?${query}` : ''}`, {
			cache: 'no-store',
		})

		if (!response.ok) {
			throw new Error('Не удалось загрузить студентов')
		}

		return readJson(response)
	}

	return studentsMock.filter(student => {
		if (groupId && student.groupId !== groupId) return false
		if (status && student.status !== status) return false
		return true
	})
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
 * Держим состав групп в моках согласованным при смене имени / группы / статуса —
 * вызывается на каждый updateStudent(), поэтому отчисление (status: 'expelled')
 * тоже освежает снимок в group.students без отдельного вызова.
 * Саму мутацию groupsMock делает entities/group (syncGroupMemberSnapshot) —
 * entities/student не пишет напрямую в чужой мок-массив.
 */
function syncStudentInGroups(updated: StudentFull) {
	syncGroupMemberSnapshot(updated.groupId, {
		id: updated.id,
		name: updated.fullName,
		status: updated.status,
	})
}
