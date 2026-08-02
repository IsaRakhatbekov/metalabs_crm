/**
 * Три корзины месяца по профилям оплаты + строки для таблицы.
 *
 * Источник правды — даты и history (не status студента: его в StudentFull нет).
 * 1) оплатили — сумма записей history за месяц покрывает плановую сумму целиком;
 * 2) ожидается — плановой суммы месяц ещё не покрыл, nextPlannedDate в этом месяце и >= asOf;
 * 3) долг — плановой суммы месяц ещё не покрыл, nextPlannedDate < asOf
 *    (для текущего месяца — в том числе просрочка с прошлого месяца).
 *
 * Профили без оплаты за месяц и с nextPlannedDate в другом будущем месяце
 * в корзины не входят. Отсрочка (см. PaymentDeferral) переносит саму nextPlannedDate,
 * поэтому должником профиль перестаёт быть автоматически — отдельной ветки для неё
 * тут не нужно; см. collectActiveDeferrals для отображения "была отсрочка" отдельным бейджем.
 *
 * Частичная оплата: если сумма записей месяца больше 0, но меньше плановой — профиль
 * остаётся в awaiting/overdue (не paid), а строка получает paidAmount/dueAmount для UI
 * "оплачено X из Y", amount при этом — оставшийся остаток долга.
 *
 * Плановая сумма — resolveEffectivePaymentAmount (временная скидка / группа / индивидуальная).
 */

import type { PaymentFull } from './types'
import { resolveEffectivePaymentAmount } from './resolveEffectivePaymentAmount'

export type MonthPaymentKind = 'paid' | 'awaiting' | 'overdue'

export type MonthPaymentBucket = {
	studentCount: number
	amountSum: number
}

export type MonthPaymentRow = {
	paymentId: string
	studentId: string
	kind: MonthPaymentKind
	/**
	 * paid — сумма фактических записей за месяц;
	 * awaiting/overdue — остаток к оплате (dueAmount - paidAmount, если была частичная оплата).
	 */
	amount: number
	/**
	 * Дата для колонки таблицы:
	 * paid — paidAt последней оплаты за месяц из history;
	 * awaiting / overdue — nextPlannedDate (срок внесения).
	 */
	date: string
	/** Уже оплачено в счёт этого месяца — только если 0 < paidAmount < dueAmount. */
	paidAmount?: number
	/** Полная плановая сумма месяца — вместе с paidAmount для UI "оплачено X из Y". */
	dueAmount?: number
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

function plannedAmount(
	payment: PaymentFull,
	month: string,
	groupPriceByStudentId?: Map<string, number>,
): number {
	return resolveEffectivePaymentAmount(
		payment,
		groupPriceByStudentId?.get(payment.studentId),
		month,
	).amount
}

/**
 * @param payments — все платёжные профили
 * @param asOf — YYYY-MM-DD, дата среза (обычно сегодня)
 * @param month — YYYY-MM, месяц отчёта; по умолчанию месяц asOf
 * @param groupPriceByStudentId — опционально: studentId → group.price
 */
export function calcMonthPaymentBuckets(
	payments: PaymentFull[],
	asOf: string,
	month: string = monthPrefix(asOf),
	groupPriceByStudentId?: Map<string, number>,
): MonthPaymentBuckets {
	const isCurrentMonth = month === monthPrefix(asOf)
	const paid = emptyBucket()
	const awaiting = emptyBucket()
	const overdue = emptyBucket()
	const rows: MonthPaymentRow[] = []

	for (const payment of payments) {
		const monthRecords = payment.history.filter(
			record => monthPrefix(record.paidAt) === month,
		)
		const dueAmount = plannedAmount(payment, month, groupPriceByStudentId)
		const paidThisMonth = monthRecords.reduce(
			(sum, record) => sum + record.amount,
			0,
		)

		if (monthRecords.length > 0 && paidThisMonth >= dueAmount) {
			const lastPaidAt = monthRecords.reduce((latest, record) =>
				record.paidAt > latest.paidAt ? record : latest,
			).paidAt

			paid.studentCount += 1
			paid.amountSum += paidThisMonth
			rows.push({
				paymentId: payment.id,
				studentId: payment.studentId,
				kind: 'paid',
				amount: paidThisMonth,
				date: lastPaidAt,
			})
			continue
		}

		const isPartial = paidThisMonth > 0
		const balance = isPartial ? dueAmount - paidThisMonth : dueAmount
		const partialFields = isPartial
			? { paidAmount: paidThisMonth, dueAmount }
			: {}
		const planned = payment.nextPlannedDate
		const plannedMonth = monthPrefix(planned)

		if (isCurrentMonth) {
			if (planned < asOf) {
				overdue.studentCount += 1
				overdue.amountSum += balance
				rows.push({
					paymentId: payment.id,
					studentId: payment.studentId,
					kind: 'overdue',
					amount: balance,
					date: planned,
					...partialFields,
				})
				continue
			}

			if (plannedMonth === month) {
				awaiting.studentCount += 1
				awaiting.amountSum += balance
				rows.push({
					paymentId: payment.id,
					studentId: payment.studentId,
					kind: 'awaiting',
					amount: balance,
					date: planned,
					...partialFields,
				})
			}
			continue
		}

		if (plannedMonth !== month) continue

		if (planned < asOf) {
			overdue.studentCount += 1
			overdue.amountSum += balance
			rows.push({
				paymentId: payment.id,
				studentId: payment.studentId,
				kind: 'overdue',
				amount: balance,
				date: planned,
				...partialFields,
			})
		} else {
			awaiting.studentCount += 1
			awaiting.amountSum += balance
			rows.push({
				paymentId: payment.id,
				studentId: payment.studentId,
				kind: 'awaiting',
				amount: balance,
				date: planned,
				...partialFields,
			})
		}
	}

	rows.sort((a, b) => a.date.localeCompare(b.date))

	return { month, paid, awaiting, overdue, rows }
}
