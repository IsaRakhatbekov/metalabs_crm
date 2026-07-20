export type CalendarCell = {
	day: number
	month: number
	year: number
	inCurrentMonth: boolean
} | null

const WEEKDAYS = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС']

const MONTHS = [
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

export function getWeekdayLabels() {
	return WEEKDAYS
}

export function getMonthLabels() {
	return MONTHS
}

export function getMonthLabel(month: number) {
	return MONTHS[month]
}

export function toDateValue(date: Date): string {
	const year = date.getFullYear()
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')
	return `${year}-${month}-${day}`
}

export function parseDateValue(value: string): Date | null {
	if (!value) return null
	const [year, month, day] = value.split('-').map(Number)
	if (!year || !month || !day) return null
	return new Date(year, month - 1, day)
}

export function formatDisplayDate(value: string): string {
	const date = parseDateValue(value)
	if (!date) return ''
	const day = String(date.getDate()).padStart(2, '0')
	const month = String(date.getMonth() + 1).padStart(2, '0')
	return `${day}.${month}.${date.getFullYear()}`
}

/** Сетка с пн, пустые ячейки вне текущего месяца */
export function getMonthCells(year: number, month: number): CalendarCell[] {
	const firstDay = new Date(year, month, 1)
	const daysInMonth = new Date(year, month + 1, 0).getDate()
	const startOffset = (firstDay.getDay() + 6) % 7
	const cells: CalendarCell[] = []

	for (let i = 0; i < startOffset; i += 1) {
		cells.push(null)
	}

	for (let day = 1; day <= daysInMonth; day += 1) {
		cells.push({
			day,
			month,
			year,
			inCurrentMonth: true,
		})
	}

	while (cells.length % 7 !== 0) {
		cells.push(null)
	}

	return cells
}

export function isSameDay(a: Date, b: Date) {
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	)
}

export function buildYearOptions(centerYear: number, range = 6): number[] {
	const years: number[] = []
	for (let year = centerYear - range; year <= centerYear + range; year += 1) {
		years.push(year)
	}
	return years
}
