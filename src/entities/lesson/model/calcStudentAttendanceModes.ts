/** Считает посещения студента: онлайн / офлайн / пропуски по прошедшим урокам. */

import type { LessonFull } from './types'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export function calcStudentAttendanceModes(
	studentId: string,
	lessons: Pick<LessonFull, 'date' | 'attendance'>[],
	today: string = todayValue(),
): { online: number; offline: number; absent: number } {
	let online = 0
	let offline = 0
	let absent = 0

	for (const lesson of lessons) {
		if (lesson.date > today) continue

		const record = lesson.attendance.find(item => item.studentId === studentId)
		if (!record) {
			absent += 1
			continue
		}

		if (record.status === 'absent') {
			absent += 1
			continue
		}

		if (record.mode === 'online') online += 1
		else offline += 1
	}

	return { online, offline, absent }
}
