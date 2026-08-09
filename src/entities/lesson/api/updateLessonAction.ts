'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import type { UpdateLessonInput } from '../model/types'
import { getLessonById, updateLesson } from './lessonApi'

export async function updateLessonAction(
	id: string,
	input: UpdateLessonInput,
) {
	const lesson = await getLessonById(id)
	if (!lesson) {
		return null
	}

	const authorized = await authorizeGroupStaff(lesson.groupId)
	if (!authorized.ok) {
		return null
	}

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
