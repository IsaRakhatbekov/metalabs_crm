'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import type { CreateLessonInput } from '../model/types'
import { createLesson } from './lessonApi'

export async function createLessonAction(input: CreateLessonInput) {
	const authorized = await authorizeGroupStaff(input.groupId)
	if (!authorized.ok) {
		throw new Error(authorized.error)
	}

	const created = await createLesson(input)

	revalidatePath('/support')
	revalidatePath(`/support/groups/${created.groupId}`)
	revalidatePath(`/support/groups/${created.groupId}/lessons/${created.id}`)
	revalidatePath('/support/attendance')
	revalidatePath(`/support/attendance/${created.groupId}`)
	revalidatePath('/support/calendar')
	revalidatePath('/student/lessons')
	revalidatePath('/student/calendar')
	revalidatePath('/manager/calendar')

	return created
}
