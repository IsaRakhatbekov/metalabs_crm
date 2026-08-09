/** Фактические поступления за произвольный диапазон дат (не календарный месяц). */

import type { PaymentFull, PaymentMethod } from './types'

export type IncomeRangeRow = {
	recordId: string
	paymentId: string
	studentId: string
	amount: number
	paidAt: string
	method: PaymentMethod
}

export type IncomeForRange = {
	total: number
	rows: IncomeRangeRow[]
}

/** from/to — YYYY-MM-DD, включительно. */
export function calcIncomeForRange(
	payments: PaymentFull[],
	from: string,
	to: string,
): IncomeForRange {
	const rows: IncomeRangeRow[] = []

	for (const payment of payments) {
		for (const record of payment.history) {
			if (record.paidAt < from || record.paidAt > to) continue
			rows.push({
				recordId: record.id,
				paymentId: payment.id,
				studentId: payment.studentId,
				amount: record.amount,
				paidAt: record.paidAt,
				method: record.method,
			})
		}
	}

	rows.sort((a, b) => a.paidAt.localeCompare(b.paidAt))
	const total = rows.reduce((sum, row) => sum + row.amount, 0)

	return { total, rows }
}
