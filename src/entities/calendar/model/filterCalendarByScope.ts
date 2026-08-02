/** Фильтрация календаря по выбранным группам и аудиториям. */

import type { CalendarModel } from './types'

export function parseCalendarScopeIds(value?: string | null): string[] | null {
	if (!value?.trim()) return null
	const ids = value
		.split(',')
		.map(part => part.trim())
		.filter(Boolean)
	return ids.length > 0 ? ids : null
}

export function filterCalendarByScope(
	calendar: CalendarModel,
	options: {
		groupIds?: string[] | null
		classroomIds?: string[] | null
		/** groupId → classroomId для стартов потоков */
		groupClassroomById?: Map<string, string | null>
	},
): CalendarModel {
	const groupSet = options.groupIds?.length
		? new Set(options.groupIds)
		: null
	const roomSet = options.classroomIds?.length
		? new Set(options.classroomIds)
		: null

	if (!groupSet && !roomSet) return calendar

	const groupClassroomById = options.groupClassroomById ?? new Map()

	return {
		...calendar,
		days: calendar.days.map(day => ({
			...day,
			lessons: day.lessons.filter(lesson => {
				if (groupSet && !groupSet.has(lesson.groupId)) return false
				if (roomSet) {
					if (!lesson.classroomId || !roomSet.has(lesson.classroomId)) {
						return false
					}
				}
				return true
			}),
			groupStarts: day.groupStarts.filter(start => {
				if (groupSet && !groupSet.has(start.groupId)) return false
				if (roomSet) {
					const roomId = groupClassroomById.get(start.groupId) ?? null
					if (!roomId || !roomSet.has(roomId)) return false
				}
				return true
			}),
			payments: day.payments.filter(payment => {
				if (groupSet && !groupSet.has(payment.groupId)) return false
				if (roomSet) {
					const roomId = groupClassroomById.get(payment.groupId) ?? null
					if (!roomId || !roomSet.has(roomId)) return false
				}
				return true
			}),
			// Авансы не привязаны к одной группе/аудитории — фильтр групп/аудиторий их не касается.
			advances: day.advances,
		})),
	}
}
