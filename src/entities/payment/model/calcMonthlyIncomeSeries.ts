/** Динамика фактических поступлений по месяцам из history. */

import type { PaymentFull } from './types'

export type MonthlyIncomePoint = {
	/** YYYY-MM */
	key: string
	label: string
	amount: number
}

function monthPrefix(date: string): string {
	return date.slice(0, 7)
}

/**
 * @param payments — все платёжные профили
 * @param anchorMonth — YYYY-MM, правый край окна
 * @param monthsBack — сколько месяцев назад включить (0 = только anchor)
 */
export function calcMonthlyIncomeSeries(
	payments: PaymentFull[],
	anchorMonth: string,
	monthsBack = 5,
): MonthlyIncomePoint[] {
	const [yearStr, monthStr] = anchorMonth.split('-')
	const anchorYear = Number(yearStr)
	const anchorMonthIndex = Number(monthStr)
	const monthlyIncomeMap = new Map<string, number>()

	for (let offset = monthsBack; offset >= 0; offset -= 1) {
		const date = new Date(anchorYear, anchorMonthIndex - 1 - offset, 1)
		const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
		monthlyIncomeMap.set(key, 0)
	}

	for (const payment of payments) {
		for (const record of payment.history) {
			const key = monthPrefix(record.paidAt)
			if (!monthlyIncomeMap.has(key)) continue
			monthlyIncomeMap.set(key, (monthlyIncomeMap.get(key) ?? 0) + record.amount)
		}
	}

	return [...monthlyIncomeMap.entries()].map(([key, amount]) => {
		const [y, m] = key.split('-')
		const labelDate = new Date(Number(y), Number(m) - 1, 1)
		const label = labelDate.toLocaleDateString('ru-RU', { month: 'long' })
		return {
			key,
			label: label.charAt(0).toUpperCase() + label.slice(1),
			amount,
		}
	})
}
