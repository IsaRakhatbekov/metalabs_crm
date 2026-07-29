'use server'

import { revalidatePath } from 'next/cache'
import { getPaymentById, updatePayment } from './paymentApi'
import type { UpdatePaymentInput } from '../model/types'

/** Server Action: правка суммы / дня оплаты. */
export async function updatePaymentAction(
	id: string,
	input: UpdatePaymentInput,
) {
	try {
		const previous = await getPaymentById(id)
		if (!previous) {
			return null
		}

		const patch: UpdatePaymentInput = { ...input }

		// Ручная смена суммы = индивидуальный план, синк группы больше не трогает.
		if (
			input.amount !== undefined &&
			input.amount !== previous.amount &&
			input.followsGroupPrice === undefined
		) {
			patch.followsGroupPrice = false
		}

		const updated = await updatePayment(id, patch)

		if (!updated) {
			return null
		}

		revalidatePath('/director/students')
		revalidatePath(`/director/students/${updated.studentId}`)
		revalidatePath('/director/calendar')
		revalidatePath('/director/payments')
		revalidatePath('/director')
		revalidatePath('/manager/students')
		revalidatePath(`/manager/students/${updated.studentId}`)
		revalidatePath('/manager/payments')
		revalidatePath('/manager/calendar')
		revalidatePath('/student/payment')

		return updated
	} catch {
		return null
	}
}
