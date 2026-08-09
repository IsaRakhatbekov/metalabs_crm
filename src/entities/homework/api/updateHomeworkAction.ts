'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import type { UpdateHomeworkInput } from '../model/types'
import { getHomeworkById, updateHomework } from './homeworkApi'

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
	const homework = await getHomeworkById(id)
	if (!homework) {
		return null
	}

	const authorized = await authorizeGroupStaff(homework.groupId)
	if (!authorized.ok) {
		return null
	}

	const updated = await updateHomework(id, input)

	if (!updated) {
		return null
	}

	revalidateHomeworkPaths(updated.groupId, updated.lessonId)
	return updated
}
