/** Расходы по дням/месяцам в произвольном диапазоне — для графика «Доходы и расходы» с переключаемым периодом. */

import {
	buildFinanceSeriesBuckets,
	financeSeriesBucketKey,
	type SeriesGranularity,
} from '@/shared/lib/buildFinanceSeriesBuckets'
import type { ExpenseRecordFull } from './types'

export type ExpenseSeriesPoint = {
	key: string
	label: string
	amount: number
}

export function calcExpenseSeriesForRange(
	expenses: ExpenseRecordFull[],
	dateFrom: string,
	dateTo: string,
	granularity: SeriesGranularity,
): ExpenseSeriesPoint[] {
	const buckets = buildFinanceSeriesBuckets(dateFrom, dateTo, granularity)
	const amountByKey = new Map<string, number>(buckets.map(bucket => [bucket.key, 0]))

	for (const expense of expenses) {
		if (expense.date < dateFrom || expense.date > dateTo) continue
		const key = financeSeriesBucketKey(expense.date, granularity)
		if (!amountByKey.has(key)) continue
		amountByKey.set(key, (amountByKey.get(key) ?? 0) + expense.amount)
	}

	return buckets.map(bucket => ({
		...bucket,
		amount: amountByKey.get(bucket.key) ?? 0,
	}))
}
