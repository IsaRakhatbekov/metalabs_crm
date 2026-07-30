/** Проценты и баллы студента по ДЗ и экзаменам (§3.5). */

import type { HomeworkFull } from './types'

export type ScoreCounts = {
	earned: number
	max: number
}

export type StudentScores = {
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	/** Сырые баллы за обычные ДЗ — earned/max, для точных цифр в UI. */
	homeworkCounts: ScoreCounts
	/** Сырые баллы за экзамены — earned/max, для точных цифр в UI. */
	examCounts: ScoreCounts
}

function isAssignedToStudent(
	homework: HomeworkFull,
	studentId: string,
): boolean {
	if (homework.assignedStudentIds === null) return true
	return homework.assignedStudentIds.includes(studentId)
}

function calcScoreCounts(
	studentId: string,
	homeworks: HomeworkFull[],
	type: HomeworkFull['type'],
): ScoreCounts {
	const items = homeworks.filter(
		homework =>
			homework.type === type && isAssignedToStudent(homework, studentId),
	)

	const max = items.reduce((sum, homework) => sum + homework.maxScore, 0)
	const earned = items.reduce((sum, homework) => {
		const submission = homework.submissions.find(
			item => item.studentId === studentId,
		)
		return sum + (submission?.score ?? 0)
	}, 0)

	return { earned, max }
}

function calcScorePercent(counts: ScoreCounts): number {
	if (counts.max < 1) return 0
	return Math.min(100, Math.round((counts.earned / counts.max) * 100))
}

export function calcStudentScores(
	studentId: string,
	attendancePercent: number,
	homeworks: HomeworkFull[],
): StudentScores {
	const homeworkCounts = calcScoreCounts(studentId, homeworks, 'regular')
	const examCounts = calcScoreCounts(studentId, homeworks, 'exam')
	const homeworkPercent = calcScorePercent(homeworkCounts)
	const examPercent = calcScorePercent(examCounts)

	return {
		attendancePercent,
		homeworkPercent,
		examPercent,
		homeworkCounts,
		examCounts,
	}
}
