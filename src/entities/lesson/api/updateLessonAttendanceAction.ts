'use server'

import { revalidatePath } from 'next/cache'
/** Прямой импорт — см. комментарий в entities/group/api/authorizeGroupStaff.ts. */
import { authorizeGroupStaff } from '@/entities/group/api/authorizeGroupStaff'
import type { LessonAttendance } from '../model/types'
import { getLessonById, updateLessonAttendance } from './lessonApi'

export async function updateLessonAttendanceAction(
	id: string,
	attendance: LessonAttendance[],
	groupId?: string,
) {
	const lesson = await getLessonById(id)
	if (!lesson) {
		return null
	}

	/** Права проверяем по реальной группе урока, не по groupId с клиента. */
	const authorized = await authorizeGroupStaff(lesson.groupId)
	if (!authorized.ok) {
		return null
	}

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
