/** Диапазоны и сетки для видов календаря: год / месяц / неделя. */

export type MonthGridCell = {
	date: string
	day: number
	inCurrentMonth: boolean
}

export type WeekGridCell = {
	date: string
	day: number
	weekdayIndex: number
}

function formatDate(date: Date): string {
	const y = date.getFullYear()
	const m = String(date.getMonth() + 1).padStart(2, '0')
	const d = String(date.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function parseDate(value: string): Date {
	const [year, month, day] = value.split('-').map(Number)
	return new Date(year, month - 1, day)
}

/** month — 1..12. Только недели, где есть дни текущего месяца (без лишней недели след. месяца). */
export function getMonthGrid(year: number, month: number): MonthGridCell[] {
	const firstOfMonth = new Date(year, month - 1, 1)
	const startOffset = (firstOfMonth.getDay() + 6) % 7
	const gridStart = new Date(year, month - 1, 1 - startOffset)

	const cells: MonthGridCell[] = []

	for (let i = 0; i < 42; i += 1) {
		const date = new Date(
			gridStart.getFullYear(),
			gridStart.getMonth(),
			gridStart.getDate() + i,
		)
		cells.push({
			date: formatDate(date),
			day: date.getDate(),
			inCurrentMonth: date.getMonth() === month - 1,
		})
	}

	// Убираем хвостовые недели, где нет ни одного дня текущего месяца
	while (cells.length > 7) {
		const tail = cells.slice(-7)
		if (tail.some(cell => cell.inCurrentMonth)) break
		cells.splice(-7, 7)
	}

	return cells
}

export function getMonthRange(
	year: number,
	month: number,
): {
	from: string
	to: string
} {
	const grid = getMonthGrid(year, month)
	return {
		from: grid[0].date,
		to: grid[grid.length - 1].date,
	}
}

/** Неделя пн–вс, содержащая anchorDate (YYYY-MM-DD) */
export function getWeekGrid(anchorDate: string): WeekGridCell[] {
	const date = parseDate(anchorDate)
	const weekdayIndex = (date.getDay() + 6) % 7
	const monday = new Date(date)
	monday.setDate(date.getDate() - weekdayIndex)

	const cells: WeekGridCell[] = []

	for (let i = 0; i < 7; i += 1) {
		const current = new Date(monday)
		current.setDate(monday.getDate() + i)
		cells.push({
			date: formatDate(current),
			day: current.getDate(),
			weekdayIndex: i,
		})
	}

	return cells
}

export function getWeekRange(anchorDate: string): {
	from: string
	to: string
} {
	const grid = getWeekGrid(anchorDate)
	return {
		from: grid[0].date,
		to: grid[grid.length - 1].date,
	}
}

export function getYearRange(year: number): {
	from: string
	to: string
} {
	return {
		from: `${year}-01-01`,
		to: `${year}-12-31`,
	}
}

export function shiftMonth(
	year: number,
	month: number,
	delta: number,
): { year: number; month: number } {
	const date = new Date(year, month - 1 + delta, 1)
	return {
		year: date.getFullYear(),
		month: date.getMonth() + 1,
	}
}

export function shiftWeek(anchorDate: string, deltaWeeks: number): string {
	const date = parseDate(anchorDate)
	date.setDate(date.getDate() + deltaWeeks * 7)
	return formatDate(date)
}

export function shiftYear(year: number, delta: number): number {
	return year + delta
}

const MONTH_LABELS = [
	'Январь',
	'Февраль',
	'Март',
	'Апрель',
	'Май',
	'Июнь',
	'Июль',
	'Август',
	'Сентябрь',
	'Октябрь',
	'Ноябрь',
	'Декабрь',
]

const MONTH_LABELS_SHORT = [
	'Янв',
	'Фев',
	'Мар',
	'Апр',
	'Май',
	'Июн',
	'Июл',
	'Авг',
	'Сен',
	'Окт',
	'Ноя',
	'Дек',
]

const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export function getCalendarMonthLabel(year: number, month: number): string {
	return `${MONTH_LABELS[month - 1]}, ${year}`
}

export function getCalendarMonthShortLabel(month: number): string {
	return MONTH_LABELS_SHORT[month - 1]
}

export function getCalendarWeekLabel(from: string, to: string): string {
	const start = parseDate(from)
	const end = parseDate(to)
	const startText = `${String(start.getDate()).padStart(2, '0')}.${String(start.getMonth() + 1).padStart(2, '0')}`
	const endText = `${String(end.getDate()).padStart(2, '0')}.${String(end.getMonth() + 1).padStart(2, '0')}.${end.getFullYear()}`
	return `${startText} – ${endText}`
}

export function getCalendarWeekdayLabels(): string[] {
	return WEEKDAY_LABELS
}

export function getCalendarMonthLabels(): string[] {
	return MONTH_LABELS
}

export function formatTodayLabel(date = new Date()): string {
	const weekdays = [
		'Воскресенье',
		'Понедельник',
		'Вторник',
		'Среда',
		'Четверг',
		'Пятница',
		'Суббота',
	]
	return `${weekdays[date.getDay()]} ${date.getDate()}`
}

export function toTodayValue(date = new Date()): string {
	return formatDate(date)
}
