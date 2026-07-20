'use server'

import { revalidatePath } from 'next/cache'
import type { LessonAttendance } from '../model/types'
import { updateLessonAttendance } from './lessonApi'

export async function updateLessonAttendanceAction(
	id: string,
	attendance: LessonAttendance[],
	groupId?: string,
) {
	const updated = await updateLessonAttendance(id, attendance)

	if (!updated) {
		return null
	}

	const resolvedGroupId = groupId ?? updated.groupId

	revalidatePath('/support')
	revalidatePath('/support/attendance')
	revalidatePath(`/support/attendance/${resolvedGroupId}`)
	revalidatePath('/mentor')
	revalidatePath('/mentor/attendance')
	revalidatePath(`/mentor/attendance/${resolvedGroupId}`)
	revalidatePath('/student')
	revalidatePath('/manager/students')

	return updated
}
