'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import type { CreateHomeworkInput } from '../model/types'
import { createHomework } from './homeworkApi'

export async function createHomeworkAction(input: CreateHomeworkInput) {
	const authorized = await authorizeGroupStaff(input.groupId)
	if (!authorized.ok) {
		throw new Error(authorized.error)
	}

	const created = await createHomework(input)

	revalidatePath('/support')
	revalidatePath(`/support/groups/${created.groupId}`)
	if (created.lessonId) {
		revalidatePath(
			`/support/groups/${created.groupId}/lessons/${created.lessonId}`,
		)
	}
	revalidatePath('/student')
	revalidatePath('/student/lessons')
	if (created.lessonId) {
		revalidatePath(`/student/lessons/${created.lessonId}`)
	}

	return created
}
