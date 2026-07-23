/**
 * Очередь посещаемости на дату: уроки групп, которые ещё нужно отметить.
 * marked = attendance уже сохранена (хотя бы одна запись).
 */

import type { LessonFull } from './types'

export type AttendanceQueueGroup = {
	id: string
	name: string
	students: { id: string }[]
}

export type TodayAttendanceItem = {
	groupId: string
	groupName: string
	lessonId: string
	date: string
	timeStart: string
	timeEnd: string
	topic: string
	studentCount: number
	/** false — нужно отметить */
	marked: boolean
	presentCount: number
}

export function isLessonAttendanceMarked(lesson: LessonFull): boolean {
	return lesson.attendance.length > 0
}

/**
 * Уроки на дату по своим группам.
 * Сначала неотмеченные, затем по времени.
 */
export function buildTodayAttendanceQueue(
	groups: AttendanceQueueGroup[],
	lessonsOnDate: LessonFull[],
): TodayAttendanceItem[] {
	const groupById = new Map(groups.map(group => [group.id, group]))

	const items: TodayAttendanceItem[] = []

	for (const lesson of lessonsOnDate) {
		const group = groupById.get(lesson.groupId)
		if (!group) continue

		const presentCount = lesson.attendance.filter(
			item => item.status === 'present',
		).length

		items.push({
			groupId: group.id,
			groupName: group.name,
			lessonId: lesson.id,
			date: lesson.date,
			timeStart: lesson.timeStart,
			timeEnd: lesson.timeEnd,
			topic: lesson.topic,
			studentCount: group.students.length,
			marked: isLessonAttendanceMarked(lesson),
			presentCount,
		})
	}

	return items.sort((a, b) => {
		if (a.marked !== b.marked) return a.marked ? 1 : -1
		return a.timeStart.localeCompare(b.timeStart)
	})
}
