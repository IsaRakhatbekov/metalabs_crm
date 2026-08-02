/** Средняя явка по группам: % присутствия по отмеченным урокам. */

import type { LessonFull } from './types'
import type { AttendanceGroupStat } from '../ui/AttendanceHub'

export function calcGroupAttendanceStats(
	lessons: LessonFull[],
): Record<string, AttendanceGroupStat> {
	const rates = new Map<string, number[]>()

	for (const lesson of lessons) {
		if (lesson.attendance.length === 0) continue
		const present = lesson.attendance.filter(
			item => item.status === 'present',
		).length
		const rate = (present / lesson.attendance.length) * 100
		const list = rates.get(lesson.groupId) ?? []
		list.push(rate)
		rates.set(lesson.groupId, list)
	}

	const stats: Record<string, AttendanceGroupStat> = {}
	for (const [groupId, list] of rates) {
		stats[groupId] = {
			attendancePercent: Math.round(
				list.reduce((sum, value) => sum + value, 0) / list.length,
			),
			markedLessons: list.length,
		}
	}
	return stats
}
