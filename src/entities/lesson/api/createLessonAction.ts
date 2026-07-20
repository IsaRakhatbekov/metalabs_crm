'use server'

import { revalidatePath } from 'next/cache'
import type { CreateLessonInput } from '../model/types'
import { createLesson } from './lessonApi'

export async function createLessonAction(input: CreateLessonInput) {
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
