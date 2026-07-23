/** Список месяцев YYYY-MM для выбора в финансовых отчётах. */

export type MonthOption = {
	value: string
	label: string
}

/**
 * @param asOf — YYYY-MM-DD
 * @param count — сколько месяцев назад включить (текущий + count-1 прошлых)
 */
export function listRecentMonths(asOf: string, count = 12): MonthOption[] {
	const [yearStr, monthStr] = asOf.split('-')
	const year = Number(yearStr)
	const month = Number(monthStr)
	const options: MonthOption[] = []

	for (let offset = 0; offset < count; offset += 1) {
		const date = new Date(year, month - 1 - offset, 1)
		const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
		const label = date.toLocaleDateString('ru-RU', {
			month: 'long',
			year: 'numeric',
		})
		options.push({
			value,
			label: label.charAt(0).toUpperCase() + label.slice(1),
		})
	}

	return options
}
