/** Считает сданные ДЗ студента: на проверке / возвращено / принято. */

import type { HomeworkFull } from './types'

function isAssignedToStudent(
	homework: HomeworkFull,
	studentId: string,
): boolean {
	if (homework.assignedStudentIds === null) return true
	return homework.assignedStudentIds.includes(studentId)
}

export function calcSubmittedHomework(
	studentId: string,
	homeworks: HomeworkFull[],
): number {
	return homeworks.filter(homework => {
		if (!isAssignedToStudent(homework, studentId)) return false

		const submission = homework.submissions.find(
			item => item.studentId === studentId,
		)
		const status = submission?.status ?? 'not_submitted'

		return (
			status === 'on_review' ||
			status === 'returned' ||
			status === 'accepted'
		)
	}).length
}
