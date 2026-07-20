import { groupsMock } from '@/entities/group'
import type {
	CreateStudentInput,
	StudentFull,
	UpdateStudentInput,
} from '../model/types'
import { studentsMock } from './mocks'

/** Пока бэка нет — работаем с моками. Потом заменить на fetch. */

export async function getStudents(groupId?: string): Promise<StudentFull[]> {
	if (!groupId) {
		return studentsMock
	}

	return studentsMock.filter(student => student.groupId === groupId)
}

export async function getStudentById(id: string): Promise<StudentFull | null> {
	return studentsMock.find(student => student.id === id) ?? null
}

export async function createStudent(
	input: CreateStudentInput,
): Promise<StudentFull> {
	const student: StudentFull = {
		id: `user-st-${Date.now()}`,
		...input,
	}

	studentsMock.push(student)
	syncStudentInGroups(student)

	return student
}

export async function updateStudent(
	id: string,
	input: UpdateStudentInput,
): Promise<StudentFull | null> {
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
	}

	studentsMock[index] = updated
	syncStudentInGroups(updated)

	return updated
}

export async function deleteStudent(id: string): Promise<boolean> {
	const index = studentsMock.findIndex(student => student.id === id)

	if (index === -1) {
		return false
	}

	const [removed] = studentsMock.splice(index, 1)

	for (const group of groupsMock) {
		group.students = group.students.filter(student => student.id !== id)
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
