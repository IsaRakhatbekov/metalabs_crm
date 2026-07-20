/** Считает дату окончания курса: старт + N месяцев. */
export function calcGroupEndDate(startDate: string, months: number): string {
	if (!startDate || months < 1) return ''

	const [year, month, day] = startDate.split('-').map(Number)
	if (!year || !month || !day) return ''

	const end = new Date(year, month - 1 + months, day)
	const y = end.getFullYear()
	const m = String(end.getMonth() + 1).padStart(2, '0')
	const d = String(end.getDate()).padStart(2, '0')

	return `${y}-${m}-${d}`
}
