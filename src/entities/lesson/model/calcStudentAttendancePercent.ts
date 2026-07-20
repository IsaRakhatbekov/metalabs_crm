/** Считает посещаемость студента в % по уже прошедшим урокам. */

import type { LessonFull } from './types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export function calcStudentAttendancePercent(
	studentId: string,
	lessons: Pick<LessonFull, 'date' | 'attendance'>[],
	today: string = todayValue(),
): number {
	const pastLessons = lessons.filter(lesson => lesson.date <= today)

	if (pastLessons.length === 0) return 0

	const presentCount = pastLessons.filter(lesson =>
		lesson.attendance.some(
			item => item.studentId === studentId && item.status === 'present',
		),
	).length

	return Math.min(100, Math.round((presentCount / pastLessons.length) * 100))
}
