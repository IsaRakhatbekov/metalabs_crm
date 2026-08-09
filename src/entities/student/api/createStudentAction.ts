'use server'

import { revalidatePath } from 'next/cache'
import { ensurePaymentFromGroup } from '@/entities/payment'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { createStudent } from './studentApi'
import type { CreateStudentInput } from '../model/types'

export async function createStudentAction(input: CreateStudentInput) {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' && reviewer.role !== 'manager')
	) {
		throw new Error('Нет доступа')
	}

	const created = await createStudent(input)
	await ensurePaymentFromGroup(created.id, created.groupId)

	revalidatePath('/manager/students')
	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${created.groupId}`)
	revalidatePath(`/manager/students/${created.id}`)
	revalidatePath('/director/students')

	return created
}
