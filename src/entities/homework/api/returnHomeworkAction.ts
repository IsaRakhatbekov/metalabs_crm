'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import type { ReturnHomeworkInput } from '../model/types'
import { getHomeworkById, returnHomework } from './homeworkApi'

export async function returnHomeworkAction(
	id: string,
	input: ReturnHomeworkInput,
) {
	const homework = await getHomeworkById(id)
	if (!homework) {
		return null
	}

	const authorized = await authorizeGroupStaff(homework.groupId)
	if (!authorized.ok) {
		return null
	}

	const updated = await returnHomework(id, input)

	if (!updated) {
		return null
	}

	revalidatePath('/support')
	revalidatePath(`/support/groups/${updated.groupId}`)
	if (updated.lessonId) {
		revalidatePath(
			`/support/groups/${updated.groupId}/lessons/${updated.lessonId}`,
		)
	}
	revalidatePath('/student')
	revalidatePath('/student/lessons')
	if (updated.lessonId) {
		revalidatePath(`/student/lessons/${updated.lessonId}`)
	}

	return updated
}
