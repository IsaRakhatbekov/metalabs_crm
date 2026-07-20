'use server'

import { revalidatePath } from 'next/cache'
import type { SubmitHomeworkInput } from '../model/types'
import { submitHomework } from './homeworkApi'

export async function submitHomeworkAction(
	id: string,
	input: SubmitHomeworkInput,
) {
	const updated = await submitHomework(id, input)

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
