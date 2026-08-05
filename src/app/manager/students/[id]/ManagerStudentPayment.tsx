'use client'

/** Блок оплаты в профиле студента у менеджера: план + фиксация. */

import { StudentPaymentCard } from '@/features/student-payment'
import type { PaymentFull } from '@/entities/payment'

type ManagerStudentPaymentProps = {
	payment: PaymentFull
	groupPrice: number | null
	studentName?: string
	today: string
	recordedBy: string
}

export function ManagerStudentPayment({
	payment,
	groupPrice,
	studentName,
	today,
	recordedBy,
}: ManagerStudentPaymentProps) {
	return (
		<StudentPaymentCard
			payment={payment}
			groupPrice={groupPrice}
			canRecord
			recordedBy={recordedBy}
			studentName={studentName}
			today={today}
		/>
	)
}
