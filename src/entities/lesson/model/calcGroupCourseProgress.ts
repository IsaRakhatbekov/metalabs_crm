/** Считает прогресс курса группы в %: прошедшие уроки / запланированные. */

import type { LessonFull } from './types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export function calcGroupCourseProgress(
	plannedLessonsCount: number,
	lessons: Pick<LessonFull, 'date'>[],
	today: string = todayValue(),
): number {
	if (plannedLessonsCount < 1) return 0

	const conductedCount = lessons.filter(lesson => lesson.date <= today).length

	return Math.min(100, Math.round((conductedCount / plannedLessonsCount) * 100))
}
