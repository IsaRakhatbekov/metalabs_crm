'use server'

import { revalidatePath } from 'next/cache'
import { ensurePaymentFromGroup } from '@/entities/payment'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { validateAvatarDataUrl } from '../model/validateAvatarDataUrl'
import { getStudentById, updateStudent } from './studentApi'
import type { UpdateStudentInput } from '../model/types'

/** Server Action: мутация на сервере (моки сейчас / fetch потом). Правит профиль — только директор/менеджер. */
export async function updateStudentAction(
	id: string,
	input: UpdateStudentInput,
) {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' && reviewer.role !== 'manager')
	) {
		return null
	}

	if (input.avatarUrl != null && !validateAvatarDataUrl(input.avatarUrl)) {
		return null
	}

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
