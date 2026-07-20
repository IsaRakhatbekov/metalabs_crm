'use server'

import { revalidatePath } from 'next/cache'
import type { ReturnHomeworkInput } from '../model/types'
import { returnHomework } from './homeworkApi'

export async function returnHomeworkAction(
	id: string,
	input: ReturnHomeworkInput,
) {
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
