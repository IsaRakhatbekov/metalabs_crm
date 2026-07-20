'use server'

import { revalidatePath } from 'next/cache'
import { deleteStudent, getStudentById } from './studentApi'

export async function deleteStudentAction(id: string) {
	const previous = await getStudentById(id)
	const deleted = await deleteStudent(id)

	if (!deleted) {
		return false
	}

	revalidatePath('/manager/students')
	revalidatePath(`/manager/students/${id}`)
	revalidatePath('/manager/groups')

	if (previous) {
		revalidatePath(`/manager/groups/${previous.groupId}`)
	}

	return true
}
