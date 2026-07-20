'use server'

import { revalidatePath } from 'next/cache'
import type { ReviewHomeworkInput } from '../model/types'
import { reviewHomework } from './homeworkApi'

export async function reviewHomeworkAction(
	id: string,
	input: ReviewHomeworkInput,
) {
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
