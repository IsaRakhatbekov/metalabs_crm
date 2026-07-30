/** Темы пропущенных уроков студента — что стоит повторить. */

import type { LessonFull } from './types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export type TopicToReview = {
	lessonId: string
	/** YYYY-MM-DD */
	date: string
	topic: string
}

export function buildTopicsToReview(
	studentId: string,
	lessons: Pick<LessonFull, 'id' | 'date' | 'topic' | 'attendance'>[],
	today: string = todayValue(),
): TopicToReview[] {
	return lessons
		.filter(lesson => lesson.date <= today)
		.filter(lesson => lesson.topic.trim().length > 0)
		.filter(
			lesson =>
				!lesson.attendance.some(
					item => item.studentId === studentId && item.status === 'present',
				),
		)
		.map(lesson => ({
			lessonId: lesson.id,
			date: lesson.date,
			topic: lesson.topic,
		}))
		.sort((a, b) => b.date.localeCompare(a.date))
}
