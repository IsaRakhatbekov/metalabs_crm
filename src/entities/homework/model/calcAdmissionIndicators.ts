/** Три показателя допуска на стажировку + порог (ТЗ 3.5). */

import type { HomeworkFull } from './types'

export const DEFAULT_ADMISSION_THRESHOLD = 95

export type AdmissionIndicators = {
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	threshold: number
	admitted: boolean
}

function isAssignedToStudent(
	homework: HomeworkFull,
	studentId: string,
): boolean {
	if (homework.assignedStudentIds === null) return true
	return homework.assignedStudentIds.includes(studentId)
}

function calcScorePercent(
	studentId: string,
	homeworks: HomeworkFull[],
	type: HomeworkFull['type'],
): number {
	const items = homeworks.filter(
		homework =>
			homework.type === type && isAssignedToStudent(homework, studentId),
	)

	if (items.length === 0) return 0

	const maxTotal = items.reduce((sum, homework) => sum + homework.maxScore, 0)
	if (maxTotal < 1) return 0

	const earnedTotal = items.reduce((sum, homework) => {
		const submission = homework.submissions.find(
			item => item.studentId === studentId,
		)
		return sum + (submission?.score ?? 0)
	}, 0)

	return Math.min(100, Math.round((earnedTotal / maxTotal) * 100))
}

export function calcAdmissionIndicators(
	studentId: string,
	attendancePercent: number,
	homeworks: HomeworkFull[],
	threshold: number = DEFAULT_ADMISSION_THRESHOLD,
): AdmissionIndicators {
	const homeworkPercent = calcScorePercent(studentId, homeworks, 'regular')
	const examPercent = calcScorePercent(studentId, homeworks, 'exam')

	return {
		attendancePercent,
		homeworkPercent,
		examPercent,
		threshold,
		admitted:
			attendancePercent >= threshold &&
			homeworkPercent >= threshold &&
			examPercent >= threshold,
	}
}
