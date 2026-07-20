/**
 * Три корзины месяца по профилям оплаты + строки для таблицы.
 *
 * Источник правды — даты и history (не status студента: его в StudentFull нет).
 * 1) оплатили — есть запись в history за месяц;
 * 2) ожидается — оплаты за месяц нет, nextPlannedDate в этом месяце и >= сегодня;
 * 3) долг — оплаты за месяц нет, nextPlannedDate < сегодня.
 *
 * Профили без оплаты за месяц и с nextPlannedDate в будущем месяце
 * в корзины не входят.
 */

import type { PaymentFull } from './types'

export type MonthPaymentKind = 'paid' | 'awaiting' | 'overdue'

export type MonthPaymentBucket = {
	studentCount: number
	amountSum: number
}

export type MonthPaymentRow = {
	paymentId: string
	studentId: string
	kind: MonthPaymentKind
	amount: number
	/**
	 * Дата для колонки таблицы:
	 * paid — paidAt последней оплаты за месяц из history;
	 * awaiting / overdue — nextPlannedDate (срок внесения).
	 */
	date: string
}

export type MonthPaymentBuckets = {
	month: string
	paid: MonthPaymentBucket
	awaiting: MonthPaymentBucket
	overdue: MonthPaymentBucket
	rows: MonthPaymentRow[]
}

function monthPrefix(date: string): string {
	return date.slice(0, 7)
}

function emptyBucket(): MonthPaymentBucket {
	return { studentCount: 0, amountSum: 0 }
}

/**
 * @param payments — все платёжные профили
 * @param today — YYYY-MM-DD
 */
export function calcMonthPaymentBuckets(
	payments: PaymentFull[],
	today: string,
): MonthPaymentBuckets {
	const month = monthPrefix(today)
	const paid = emptyBucket()
	const awaiting = emptyBucket()
	const overdue = emptyBucket()
	const rows: MonthPaymentRow[] = []

	for (const payment of payments) {
		const monthRecords = payment.history.filter(
			record => monthPrefix(record.paidAt) === month,
		)

		if (monthRecords.length > 0) {
			const amountSum = monthRecords.reduce(
				(sum, record) => sum + record.amount,
				0,
			)
			const lastPaidAt =
				monthRecords.reduce((latest, record) =>
					record.paidAt > latest.paidAt ? record : latest,
				).paidAt

			paid.studentCount += 1
			paid.amountSum += amountSum
			rows.push({
				paymentId: payment.id,
				studentId: payment.studentId,
				kind: 'paid',
				amount: amountSum,
				date: lastPaidAt,
			})
			continue
		}

		const planned = payment.nextPlannedDate

		if (planned < today) {
			overdue.studentCount += 1
			overdue.amountSum += payment.amount
			rows.push({
				paymentId: payment.id,
				studentId: payment.studentId,
				kind: 'overdue',
				amount: payment.amount,
				date: planned,
			})
			continue
		}

		if (monthPrefix(planned) === month) {
			awaiting.studentCount += 1
			awaiting.amountSum += payment.amount
			rows.push({
				paymentId: payment.id,
				studentId: payment.studentId,
				kind: 'awaiting',
				amount: payment.amount,
				date: planned,
			})
		}
	}

	rows.sort((a, b) => a.date.localeCompare(b.date))

	return { month, paid, awaiting, overdue, rows }
}
