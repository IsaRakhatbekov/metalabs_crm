'use server'

import { revalidatePath } from 'next/cache'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import type { SubmitHomeworkInput } from '../model/types'
import { submitHomework } from './homeworkApi'

/** Студент сдаёт только своё ДЗ — id студента берём из сессии, не из входа. */
export async function submitHomeworkAction(
	id: string,
	input: SubmitHomeworkInput,
) {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		reviewer.role !== 'student' ||
		reviewer.profileId !== input.studentId
	) {
		return null
	}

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
