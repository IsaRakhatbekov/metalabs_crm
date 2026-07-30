/** Текущая серия пропусков подряд — от последнего прошедшего урока назад, пока не встретится «был». */

import type { LessonFull } from './types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export function calcConsecutiveMissedLessons(
	studentId: string,
	lessons: Pick<LessonFull, 'date' | 'attendance'>[],
	today: string = todayValue(),
): number {
	const pastLessons = lessons
		.filter(lesson => lesson.date <= today)
		.slice()
		.sort((a, b) => b.date.localeCompare(a.date))

	let streak = 0
	for (const lesson of pastLessons) {
		const present = lesson.attendance.some(
			item => item.studentId === studentId && item.status === 'present',
		)
		if (present) break
		streak += 1
	}

	return streak
}
