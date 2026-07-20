'use server'

import { revalidatePath } from 'next/cache'
import type { UpdateLessonInput } from '../model/types'
import { updateLesson } from './lessonApi'

export async function updateLessonAction(
	id: string,
	input: UpdateLessonInput,
) {
	const updated = await updateLesson(id, input)

	if (!updated) {
		return null
	}

	revalidatePath('/support')
	revalidatePath(`/support/groups/${updated.groupId}`)
	revalidatePath(`/support/groups/${updated.groupId}/lessons/${updated.id}`)
	revalidatePath('/support/attendance')
	revalidatePath(`/support/attendance/${updated.groupId}`)
	revalidatePath('/support/calendar')
	revalidatePath('/student/lessons')
	revalidatePath(`/student/lessons/${updated.id}`)
	revalidatePath('/student/calendar')
	revalidatePath('/manager/calendar')

	return updated
}
