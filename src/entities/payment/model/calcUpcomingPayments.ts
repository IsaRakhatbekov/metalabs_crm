/**
 * Оплаты, у которых nextPlannedDate наступает в ближайшие N дней (по умолчанию 3).
 * В отличие от calcMonthPaymentBuckets — не привязано к календарному месяцу:
 * скользящее окно [asOf; asOf + windowDays]. Просроченные (nextPlannedDate < asOf)
 * сюда не попадают — это уже «Долг», отдельная история.
 */

import type { PaymentFull } from './types'
import { resolveEffectivePaymentAmount } from './resolveEffectivePaymentAmount'

export type UpcomingPaymentRow = {
	paymentId: string
	studentId: string
	amount: number
	dueDate: string
	daysUntilDue: number
}

function addDays(date: string, days: number): string {
	const [year, month, day] = date.split('-').map(Number)
	const next = new Date(year, month - 1, day + days)
	const y = next.getFullYear()
	const m = String(next.getMonth() + 1).padStart(2, '0')
	const d = String(next.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function daysBetween(from: string, to: string): number {
	const [fy, fm, fd] = from.split('-').map(Number)
	const [ty, tm, td] = to.split('-').map(Number)
	const fromUtc = Date.UTC(fy, fm - 1, fd)
	const toUtc = Date.UTC(ty, tm - 1, td)
	return Math.round((toUtc - fromUtc) / 86_400_000)
}

export function calcUpcomingPayments(
	payments: PaymentFull[],
	asOf: string,
	windowDays: number = 3,
	groupPriceByStudentId?: Map<string, number>,
): UpcomingPaymentRow[] {
	const horizon = addDays(asOf, windowDays)

	return payments
		.filter(
			payment =>
				payment.nextPlannedDate >= asOf && payment.nextPlannedDate <= horizon,
		)
		.map(payment => ({
			paymentId: payment.id,
			studentId: payment.studentId,
			amount: resolveEffectivePaymentAmount(
				payment,
				groupPriceByStudentId?.get(payment.studentId),
				asOf,
			).amount,
			dueDate: payment.nextPlannedDate,
			daysUntilDue: daysBetween(asOf, payment.nextPlannedDate),
		}))
		.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}
