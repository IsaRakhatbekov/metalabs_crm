'use server'

import { revalidatePath } from 'next/cache'
import type { UpdateHomeworkInput } from '../model/types'
import { updateHomework } from './homeworkApi'

function revalidateHomeworkPaths(groupId: string, lessonId: string | null) {
	revalidatePath('/support')
	revalidatePath(`/support/groups/${groupId}`)
	if (lessonId) {
		revalidatePath(`/support/groups/${groupId}/lessons/${lessonId}`)
	}
	revalidatePath('/student')
	revalidatePath('/student/lessons')
	if (lessonId) {
		revalidatePath(`/student/lessons/${lessonId}`)
	}
	revalidatePath(`/manager/groups/${groupId}`)
}

export async function updateHomeworkAction(
	id: string,
	input: UpdateHomeworkInput,
) {
	const updated = await updateHomework(id, input)

	if (!updated) {
		return null
	}

	revalidateHomeworkPaths(updated.groupId, updated.lessonId)
	return updated
}
