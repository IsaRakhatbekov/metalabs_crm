'use server'

import { revalidatePath } from 'next/cache'
import { deleteGroup } from './groupApi'

export async function deleteGroupAction(id: string) {
	const deleted = await deleteGroup(id)

	if (!deleted) {
		return false
	}

	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${id}`)

	return true
}
