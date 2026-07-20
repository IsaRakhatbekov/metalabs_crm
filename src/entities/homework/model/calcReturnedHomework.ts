/** Считает возвращённые ДЗ студента. */

import type { HomeworkFull } from './types'

function isAssignedToStudent(
	homework: HomeworkFull,
	studentId: string,
): boolean {
	if (homework.assignedStudentIds === null) return true
	return homework.assignedStudentIds.includes(studentId)
}

export function calcReturnedHomework(
	studentId: string,
	homeworks: HomeworkFull[],
): number {
	return homeworks.filter(homework => {
		if (!isAssignedToStudent(homework, studentId)) return false

		const submission = homework.submissions.find(
			item => item.studentId === studentId,
		)

		return submission?.status === 'returned'
	}).length
}
