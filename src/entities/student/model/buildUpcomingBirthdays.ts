/** Дни рождения студентов в ближайшие N дней (месяц+день, год не важен). */

import type { StudentFull } from './types'

export type UpcomingBirthdayItem = {
	studentId: string
	fullName: string
	groupId: string
	/** YYYY-MM-DD, исходная дата рождения */
	birthDate: string
	/** Через сколько дней (0 — сегодня) */
	daysUntil: number
}

const DEFAULT_WINDOW_DAYS = 3

function monthDay(date: string): string {
	return date.slice(5, 10)
}

function parseYmd(value: string): { y: number; m: number; d: number } | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
	if (!match) return null
	return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) }
}

/** Ближайшее наступление дня рождения (месяц+день) от today, в текущем или следующем году. */
function daysUntilNextOccurrence(birthDate: string, today: string): number | null {
	const birth = parseYmd(birthDate)
	const now = parseYmd(today)
	if (!birth || !now) return null

	const todayMs = new Date(now.y, now.m - 1, now.d).getTime()
	const thisYear = new Date(now.y, birth.m - 1, birth.d).getTime()
	const nextYear = new Date(now.y + 1, birth.m - 1, birth.d).getTime()

	const target = thisYear >= todayMs ? thisYear : nextYear
	return Math.round((target - todayMs) / (24 * 60 * 60 * 1000))
}

export function buildUpcomingBirthdays(
	students: StudentFull[],
	today: string,
	windowDays: number = DEFAULT_WINDOW_DAYS,
): UpcomingBirthdayItem[] {
	const items: UpcomingBirthdayItem[] = []

	for (const student of students) {
		if (!student.birthDate || student.status !== 'active') continue

		const daysUntil = daysUntilNextOccurrence(student.birthDate, today)
		if (daysUntil == null || daysUntil < 0 || daysUntil > windowDays) continue

		items.push({
			studentId: student.id,
			fullName: student.fullName,
			groupId: student.groupId,
			birthDate: student.birthDate,
			daysUntil,
		})
	}

	return items.sort((a, b) => {
		if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil
		return monthDay(a.birthDate).localeCompare(monthDay(b.birthDate))
	})
}
