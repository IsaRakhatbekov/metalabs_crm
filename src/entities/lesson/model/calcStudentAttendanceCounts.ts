/** Сырые числа посещаемости студента (сколько был / сколько прошло уроков) — основа для calcStudentAttendancePercent и для точных цифр в UI. */

import type { LessonFull } from './types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export type AttendanceCounts = {
	present: number
	total: number
}

export function calcStudentAttendanceCounts(
	studentId: string,
	lessons: Pick<LessonFull, 'date' | 'attendance'>[],
	today: string = todayValue(),
): AttendanceCounts {
	const pastLessons = lessons.filter(lesson => lesson.date <= today)

	const present = pastLessons.filter(lesson =>
		lesson.attendance.some(
			item => item.studentId === studentId && item.status === 'present',
		),
	).length

	return { present, total: pastLessons.length }
}
