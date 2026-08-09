'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import type { ReviewHomeworkInput } from '../model/types'
import { getHomeworkById, reviewHomework } from './homeworkApi'

export async function reviewHomeworkAction(
	id: string,
	input: ReviewHomeworkInput,
) {
	const homework = await getHomeworkById(id)
	if (!homework) {
		return null
	}

	const authorized = await authorizeGroupStaff(homework.groupId)
	if (!authorized.ok) {
		return null
	}

	const updated = await reviewHomework(id, input)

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
