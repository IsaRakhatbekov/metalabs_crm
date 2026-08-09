'use server'

import { revalidatePath } from 'next/cache'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { addPaymentRecord, getPaymentById } from './paymentApi'
import type { AddPaymentRecordInput } from '../model/types'

/**
 * Server Action: зафиксировать факт оплаты.
 * Директор и любой менеджер (в т.ч. с ограниченным доступом — это его повседневная
 * работа, не правка финансовых условий) — см. updatePaymentAction для сравнения.
 */
export async function addPaymentRecordAction(
	id: string,
	input: AddPaymentRecordInput,
) {
	try {
		const reviewer = await getCurrentUser()
		if (
			!reviewer ||
			(reviewer.role !== 'director' && reviewer.role !== 'manager')
		) {
			return null
		}

		const previous = await getPaymentById(id)

		if (!previous) {
			return null
		}

		const updated = await addPaymentRecord(id, input)

		if (!updated) {
			return null
		}

		revalidatePath('/manager/payments')
		revalidatePath('/manager/students')
		revalidatePath(`/manager/students/${updated.studentId}`)
		revalidatePath('/manager/calendar')
		revalidatePath('/director/payments')
		revalidatePath('/director/students')
		revalidatePath(`/director/students/${updated.studentId}`)
		revalidatePath('/director/calendar')
		revalidatePath('/director')
		revalidatePath('/student/payment')

		return updated
	} catch {
		return null
	}
}
