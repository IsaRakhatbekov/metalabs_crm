/**
 * Кто должен был отметиться на сегодняшних уроках, но не отметился —
 * считается на лету при каждом заходе на отчёт директора (реального крона нет,
 * см. project-metalabs-backend-dev-tasks: настоящий пуш ровно на 40-й минуте
 * нужен бэкенду). Пока — best-effort: пересчитывается при каждом открытии
 * страницы отчёта.
 */

import { MISSING_THRESHOLD_MINUTES } from './types'
import type { EmployeeCheckInFull } from './types'

export type RequiredCheckIn = {
	employeeId: string
	employeeName: string
	groupId: string
	groupName: string
	lessonId: string
	/** YYYY-MM-DD */
	date: string
	/** HH:mm */
	scheduledTime: string
}

export type MissingCheckIn = RequiredCheckIn & {
	minutesOverdue: number
}

function scheduledDateTime(date: string, time: string, now: Date): Date {
	const [hours, minutes] = time.split(':').map(Number)
	const result = new Date(now)
	result.setFullYear(
		Number(date.slice(0, 4)),
		Number(date.slice(5, 7)) - 1,
		Number(date.slice(8, 10)),
	)
	result.setHours(hours || 0, minutes || 0, 0, 0)
	return result
}

export function detectMissingCheckIns(
	required: RequiredCheckIn[],
	checkIns: EmployeeCheckInFull[],
	now: Date = new Date(),
	thresholdMinutes: number = MISSING_THRESHOLD_MINUTES,
): MissingCheckIn[] {
	const checkedInKeys = new Set(
		checkIns.map(item => `${item.employeeId}__${item.lessonId}`),
	)

	const result: MissingCheckIn[] = []

	for (const item of required) {
		const key = `${item.employeeId}__${item.lessonId}`
		if (checkedInKeys.has(key)) continue

		const scheduled = scheduledDateTime(item.date, item.scheduledTime, now)
		const minutesOverdue = Math.floor((now.getTime() - scheduled.getTime()) / 60000)

		if (minutesOverdue >= thresholdMinutes) {
			result.push({ ...item, minutesOverdue })
		}
	}

	return result.sort((a, b) => b.minutesOverdue - a.minutesOverdue)
}
