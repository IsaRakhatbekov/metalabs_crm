'use server'

import { revalidatePath } from 'next/cache'
import { ensurePaymentFromGroup } from '@/entities/payment'
import { createStudent } from './studentApi'
import type { CreateStudentInput } from '../model/types'

export async function createStudentAction(input: CreateStudentInput) {
	const created = await createStudent(input)
	await ensurePaymentFromGroup(created.id, created.groupId)

	revalidatePath('/manager/students')
	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${created.groupId}`)
	revalidatePath(`/manager/students/${created.id}`)
	revalidatePath('/director/students')

	return created
}
