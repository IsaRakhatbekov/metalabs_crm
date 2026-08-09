/**
 * Общие «корзины» дат для финансовых графиков с переключаемой детализацией
 * (по дням — короткие периоды типа недели, по месяцам — длинные). Переиспользуется
 * доходами и расходами, чтобы обе серии считались по одинаковым корзинам и их
 * можно было честно вычесть друг из друга (доходы − расходы = чистая сумма).
 */

export type SeriesGranularity = 'day' | 'month'

export type SeriesBucket = {
	/** YYYY-MM-DD (day) или YYYY-MM (month) */
	key: string
	label: string
}

function formatDayLabel(key: string): string {
	const [, month, day] = key.split('-')
	return `${day}.${month}`
}

function formatMonthLabel(key: string): string {
	const [year, month] = key.split('-')
	const date = new Date(Number(year), Number(month) - 1, 1)
	const label = date.toLocaleDateString('ru-RU', { month: 'short' })
	return (label.charAt(0).toUpperCase() + label.slice(1)).replace('.', '')
}

export function buildFinanceSeriesBuckets(
	dateFrom: string,
	dateTo: string,
	granularity: SeriesGranularity,
): SeriesBucket[] {
	const buckets: SeriesBucket[] = []

	if (granularity === 'day') {
		const [fromY, fromM, fromD] = dateFrom.split('-').map(Number)
		const [toY, toM, toD] = dateTo.split('-').map(Number)
		const cursor = new Date(fromY, fromM - 1, fromD)
		const end = new Date(toY, toM - 1, toD)

		while (cursor <= end) {
			const y = cursor.getFullYear()
			const m = String(cursor.getMonth() + 1).padStart(2, '0')
			const d = String(cursor.getDate()).padStart(2, '0')
			const key = `${y}-${m}-${d}`
			buckets.push({ key, label: formatDayLabel(key) })
			cursor.setDate(cursor.getDate() + 1)
		}

		return buckets
	}

	const [fromY, fromM] = dateFrom.split('-').map(Number)
	const [toY, toM] = dateTo.split('-').map(Number)
	let y = fromY
	let m = fromM

	while (y < toY || (y === toY && m <= toM)) {
		const key = `${y}-${String(m).padStart(2, '0')}`
		buckets.push({ key, label: formatMonthLabel(key) })
		m += 1
		if (m > 12) {
			m = 1
			y += 1
		}
	}

	return buckets
}

/** Ключ корзины для конкретной даты записи (YYYY-MM-DD) — день целиком или её месяц. */
export function financeSeriesBucketKey(
	date: string,
	granularity: SeriesGranularity,
): string {
	return granularity === 'day' ? date : date.slice(0, 7)
}
