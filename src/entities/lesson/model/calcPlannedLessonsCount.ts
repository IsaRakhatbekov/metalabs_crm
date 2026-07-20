/** Считает, сколько уроков будет в курсе по датам и дням недели. */

const WEEKDAY_INDEX: Record<string, number> = {
	sun: 0,
	mon: 1,
	tue: 2,
	wed: 3,
	thu: 4,
	fri: 5,
	sat: 6,
}

function parseDate(value: string): Date | null {
	const [year, month, day] = value.split('-').map(Number)
	if (!year || !month || !day) return null
	return new Date(year, month - 1, day)
}

export function calcPlannedLessonsCount(
	startDate: string,
	endDate: string,
	days: string[],
): number {
	if (!startDate || !endDate || days.length === 0) return 0

	const start = parseDate(startDate)
	const end = parseDate(endDate)
	if (!start || !end || start > end) return 0

	const allowedDays = new Set(
		days.map(day => WEEKDAY_INDEX[day]).filter((index): index is number => index !== undefined),
	)
	if (allowedDays.size === 0) return 0

	let count = 0
	const cursor = new Date(start)

	while (cursor <= end) {
		if (allowedDays.has(cursor.getDay())) {
			count += 1
		}
		cursor.setDate(cursor.getDate() + 1)
	}

	return count
}
