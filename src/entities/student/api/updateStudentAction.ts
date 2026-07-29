'use server'

import { revalidatePath } from 'next/cache'
import { ensurePaymentFromGroup } from '@/entities/payment'
import { getStudentById, updateStudent } from './studentApi'
import type { UpdateStudentInput } from '../model/types'

/** Server Action: мутация на сервере (моки сейчас / fetch потом). */
export async function updateStudentAction(
	id: string,
	input: UpdateStudentInput,
) {
	const previous = await getStudentById(id)
	const updated = await updateStudent(id, input)

	if (!updated) {
		return null
	}

	if (previous && previous.groupId !== updated.groupId) {
		await ensurePaymentFromGroup(updated.id, updated.groupId)
		revalidatePath(`/manager/groups/${previous.groupId}`)
	}

	revalidatePath('/manager/students')
	revalidatePath(`/manager/students/${id}`)
	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${updated.groupId}`)
	revalidatePath('/director/students')
	revalidatePath(`/director/students/${id}`)

	return updated
}
