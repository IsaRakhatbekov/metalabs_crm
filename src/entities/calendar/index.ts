/** Публичное API view-модели Календарь (§3.6). */

export type {
	CalendarAdvanceItem,
	CalendarDay,
	CalendarGroupStart,
	CalendarLessonItem,
	CalendarModel,
	CalendarPaymentItem,
	CalendarViewMode,
} from './model/types'

export type { BuildCalendarInput } from './model/buildCalendar'
export { buildCalendar } from './model/buildCalendar'
export {
	filterCalendarByScope,
	parseCalendarScopeIds,
} from './model/filterCalendarByScope'
export { filterCalendarByPaymentDateRange } from './model/filterCalendarByPaymentDateRange'

export type { MonthGridCell, WeekGridCell } from './model/getMonthGrid'
export {
	formatTodayLabel,
	getCalendarMonthLabel,
	getCalendarMonthLabels,
	getCalendarMonthShortLabel,
	getCalendarWeekLabel,
	getCalendarWeekdayLabels,
	getMonthGrid,
	getMonthRange,
	getWeekGrid,
	getWeekRange,
	getYearRange,
	shiftMonth,
	shiftWeek,
	shiftYear,
	toTodayValue,
} from './model/getMonthGrid'

export type { GetCalendarParams } from './api/calendarApi'
export { getCalendar } from './api/calendarApi'

export { CalendarMonth } from './ui/CalendarMonth'
export { CalendarScopeFilters } from './ui/CalendarScopeFilters'
export type { CalendarScopeFilterOption } from './ui/CalendarScopeFilters'
export { CalendarPaymentDateFilter } from './ui/CalendarPaymentDateFilter'

export type { CalendarLegendItem } from './ui/groupTones'
export {
	buildGroupToneMap,
	buildLegendItems,
	GROUP_TONE_COUNT,
} from './ui/groupTones'
