'use client'

/** Блок оплаты в профиле студента у менеджера: план + фиксация. */

import { StudentPaymentCard } from '@/features/student-payment'
import type { PaymentFull } from '@/entities/payment'

/** Пока нет auth — фиксируем от имени менеджера-мока. */
const MANAGER_RECORDED_BY = 'user-mgr1'

type ManagerStudentPaymentProps = {
	payment: PaymentFull
	groupPrice: number | null
	studentName?: string
}

export function ManagerStudentPayment({
	payment,
	groupPrice,
	studentName,
}: ManagerStudentPaymentProps) {
	return (
		<StudentPaymentCard
			payment={payment}
			groupPrice={groupPrice}
			canRecord
			recordedBy={MANAGER_RECORDED_BY}
			studentName={studentName}
		/>
	)
}
