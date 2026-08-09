/** Затраты за произвольный диапазон дат, с разбивкой по категориям. */

import type { ExpenseRecordFull } from './types'

export type ExpenseRangeCategoryTotal = {
	categoryId: string
	categoryLabel: string
	amount: number
}

export type ExpensesForRange = {
	total: number
	byCategory: ExpenseRangeCategoryTotal[]
	records: ExpenseRecordFull[]
}

/** from/to — YYYY-MM-DD, включительно. */
export function calcExpensesForRange(
	records: ExpenseRecordFull[],
	from: string,
	to: string,
): ExpensesForRange {
	const inRange = records
		.filter(record => record.date >= from && record.date <= to)
		.sort((a, b) => a.date.localeCompare(b.date))

	const total = inRange.reduce((sum, record) => sum + record.amount, 0)

	const byCategoryMap = new Map<string, ExpenseRangeCategoryTotal>()
	for (const record of inRange) {
		const existing = byCategoryMap.get(record.categoryId)
		if (existing) {
			existing.amount += record.amount
		} else {
			byCategoryMap.set(record.categoryId, {
				categoryId: record.categoryId,
				categoryLabel: record.categoryLabel,
				amount: record.amount,
			})
		}
	}
	const byCategory = [...byCategoryMap.values()].sort(
		(a, b) => b.amount - a.amount,
	)

	return { total, byCategory, records: inRange }
}
