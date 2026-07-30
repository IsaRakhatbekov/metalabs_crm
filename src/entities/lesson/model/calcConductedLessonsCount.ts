/** Сколько уроков группы уже фактически прошло (дата ≤ сегодня) — для точных цифр в UI прогресса курса. */

import type { LessonFull } from './types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export function calcConductedLessonsCount(
	lessons: Pick<LessonFull, 'date'>[],
	today: string = todayValue(),
): number {
	return lessons.filter(lesson => lesson.date <= today).length
}
