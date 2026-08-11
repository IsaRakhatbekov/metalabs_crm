/** Фильтрация оплат в календаре по диапазону плановой даты (уроки/старты потоков/авансы не трогает). */

import type { CalendarModel } from './types'

export function filterCalendarByPaymentDateRange(
	calendar: CalendarModel,
	range: { from?: string | null; to?: string | null },
): CalendarModel {
	const from = range.from?.trim() || null
	const to = range.to?.trim() || null

	if (!from || !to) return calendar

	return {
		...calendar,
		days: calendar.days.map(day => {
			if (day.date < from || day.date > to) {
				return { ...day, payments: [] }
			}
			return day
		}),
	}
}
