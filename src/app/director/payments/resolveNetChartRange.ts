/** Период для графика «Доходы и расходы» на странице «Оплаты» директора. */

import type { SeriesGranularity } from '@/shared/lib/buildFinanceSeriesBuckets'

export type NetChartPeriod = '12m' | '6m' | '3m' | '1m' | 'week' | 'custom'

export const NET_CHART_PERIODS: NetChartPeriod[] = [
	'12m',
	'6m',
	'3m',
	'1m',
	'week',
	'custom',
]

export function isNetChartPeriod(value: string): value is NetChartPeriod {
	return (NET_CHART_PERIODS as string[]).includes(value)
}

/** Диапазон дольше этого — считаем по месяцам, короче — по дням (иначе точек слишком мало/много). */
const CUSTOM_RANGE_MONTH_THRESHOLD_DAYS = 60

function subtractDays(dateStr: string, days: number): string {
	const [y, m, d] = dateStr.split('-').map(Number)
	const date = new Date(y, m - 1, d)
	date.setDate(date.getDate() - days)
	const yy = date.getFullYear()
	const mm = String(date.getMonth() + 1).padStart(2, '0')
	const dd = String(date.getDate()).padStart(2, '0')
	return `${yy}-${mm}-${dd}`
}

function firstDayOfMonthsAgo(dateStr: string, monthsBack: number): string {
	const [y, m] = dateStr.split('-').map(Number)
	const date = new Date(y, m - 1 - monthsBack, 1)
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`
}

export type NetChartRange = {
	dateFrom: string
	dateTo: string
	granularity: SeriesGranularity
}

export function resolveNetChartRange(
	period: NetChartPeriod,
	today: string,
	customFrom: string,
	customTo: string,
): NetChartRange {
	switch (period) {
		case '12m':
			return {
				dateFrom: firstDayOfMonthsAgo(today, 11),
				dateTo: today,
				granularity: 'month',
			}
		case '6m':
			return {
				dateFrom: firstDayOfMonthsAgo(today, 5),
				dateTo: today,
				granularity: 'month',
			}
		case '3m':
			return {
				dateFrom: firstDayOfMonthsAgo(today, 2),
				dateTo: today,
				granularity: 'month',
			}
		case '1m':
			return { dateFrom: subtractDays(today, 29), dateTo: today, granularity: 'day' }
		case 'week':
			return { dateFrom: subtractDays(today, 6), dateTo: today, granularity: 'day' }
		case 'custom': {
			const from = customFrom || subtractDays(today, 29)
			const to = customTo && customTo >= from ? customTo : today
			const spanDays = Math.round(
				(new Date(to).getTime() - new Date(from).getTime()) / 86_400_000,
			)
			return {
				dateFrom: from,
				dateTo: to,
				granularity: spanDays > CUSTOM_RANGE_MONTH_THRESHOLD_DAYS ? 'month' : 'day',
			}
		}
	}
}
