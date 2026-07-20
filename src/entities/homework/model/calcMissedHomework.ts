/** Считает пропущенные ДЗ студента: просрочено и не сдано / всего назначено. */

import type { HomeworkFull } from './types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function isAssignedToStudent(
	homework: HomeworkFull,
	studentId: string,
): boolean {
	if (homework.assignedStudentIds === null) return true
	return homework.assignedStudentIds.includes(studentId)
}

function getSubmissionStatus(
	homework: HomeworkFull,
	studentId: string,
): HomeworkFull['submissions'][number]['status'] {
	const submission = homework.submissions.find(
		item => item.studentId === studentId,
	)
	return submission?.status ?? 'not_submitted'
}

export function calcMissedHomework(
	studentId: string,
	homeworks: HomeworkFull[],
	today: string = todayValue(),
): { missed: number; total: number } {
	const assigned = homeworks.filter(homework =>
		isAssignedToStudent(homework, studentId),
	)

	const missed = assigned.filter(homework => {
		const status = getSubmissionStatus(homework, studentId)
		return homework.dueAt < today && status === 'not_submitted'
	}).length

	return { missed, total: assigned.length }
}
