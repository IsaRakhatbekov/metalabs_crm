/** Доходы по дням/месяцам в произвольном диапазоне — для графика «Доходы и расходы» с переключаемым периодом. */

import {
	buildFinanceSeriesBuckets,
	financeSeriesBucketKey,
	type SeriesGranularity,
} from '@/shared/lib/buildFinanceSeriesBuckets'
import type { PaymentFull } from './types'

export type FinanceSeriesPoint = {
	key: string
	label: string
	amount: number
}

export function calcIncomeSeriesForRange(
	payments: PaymentFull[],
	dateFrom: string,
	dateTo: string,
	granularity: SeriesGranularity,
): FinanceSeriesPoint[] {
	const buckets = buildFinanceSeriesBuckets(dateFrom, dateTo, granularity)
	const amountByKey = new Map<string, number>(buckets.map(bucket => [bucket.key, 0]))

	for (const payment of payments) {
		for (const record of payment.history) {
			if (record.paidAt < dateFrom || record.paidAt > dateTo) continue
			const key = financeSeriesBucketKey(record.paidAt, granularity)
			if (!amountByKey.has(key)) continue
			amountByKey.set(key, (amountByKey.get(key) ?? 0) + record.amount)
		}
	}

	return buckets.map(bucket => ({
		...bucket,
		amount: amountByKey.get(bucket.key) ?? 0,
	}))
}
