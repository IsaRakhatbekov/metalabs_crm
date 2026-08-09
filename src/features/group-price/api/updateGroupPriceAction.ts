'use server'

import { revalidatePath } from 'next/cache'
import { getGroupById, updateGroup } from '@/entities/group'
import { syncPaymentsAmountForStudents } from '@/entities/payment'
import { getStudents } from '@/entities/student'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'

export type UpdateGroupPriceResult =
	| { ok: true; price: number }
	| { ok: false; error: string }

export async function updateGroupPriceAction(input: {
	groupId: string
	price: string
}): Promise<UpdateGroupPriceResult> {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' && reviewer.role !== 'manager')
	) {
		return { ok: false, error: 'Нет доступа' }
	}

	const group = await getGroupById(input.groupId)
	if (!group) {
		return { ok: false, error: 'Группа не найдена' }
	}

	const priceDigits = input.price.trim().replace(/\D/g, '')
	const price = Number(priceDigits)
	if (!priceDigits || !Number.isFinite(price) || price <= 0) {
		return { ok: false, error: 'Укажите оплату в месяц' }
	}

	try {
		const updated = await updateGroup(group.id, { price })
		if (!updated) {
			return { ok: false, error: 'Группа не найдена' }
		}

		const students = await getStudents(group.id)
		await syncPaymentsAmountForStudents(
			students.map(student => student.id),
			updated.price,
		)

		revalidatePath('/director/groups')
		revalidatePath(`/director/groups/${group.id}`)
		revalidatePath('/manager/groups')
		revalidatePath(`/manager/groups/${group.id}`)
		revalidatePath('/director/students')
		revalidatePath('/manager/students')
		revalidatePath('/student/payment')

		return { ok: true, price: updated.price }
	} catch (error) {
		return {
			ok: false,
			error:
				error instanceof Error
					? error.message
					: 'Не удалось сохранить оплату',
		}
	}
}
