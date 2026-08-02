/**
 * Профили с недавней отсрочкой, чей новый срок (toDate) ещё не наступил —
 * для отдельного бейджа/вкладки "Отсрочка". Сама nextPlannedDate уже перенесена
 * (см. PaymentDeferral), эта функция только достаёт данные для отображения.
 */

import type { PaymentFull } from './types'

export type ActiveDeferralRow = {
	paymentId: string
	studentId: string
	fromDate: string
	toDate: string
	note: string | null
	requestedAt: string
}

export function collectActiveDeferrals(
	payments: PaymentFull[],
	asOf: string,
): ActiveDeferralRow[] {
	return payments
		.filter(
			payment =>
				payment.activeDeferral != null && payment.activeDeferral.toDate >= asOf,
		)
		.map(payment => {
			const deferral = payment.activeDeferral as NonNullable<
				PaymentFull['activeDeferral']
			>
			return {
				paymentId: payment.id,
				studentId: payment.studentId,
				fromDate: deferral.fromDate,
				toDate: deferral.toDate,
				note: deferral.note,
				requestedAt: deferral.requestedAt,
			}
		})
		.sort((a, b) => a.toDate.localeCompare(b.toDate))
}
