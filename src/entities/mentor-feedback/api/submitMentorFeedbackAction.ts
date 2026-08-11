'use server'

/** Студент отправляет анонимный отзыв про ментора/саппорта своей группы. */

import { revalidatePath } from 'next/cache'
import { getGroupById } from '@/entities/group'
import { getStudentById } from '@/entities/student'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { createMentorFeedback } from './mentorFeedbackApi'
import type { MentorFeedbackCategory, MentorFeedbackTargetRole } from '../model/types'

export type SubmitMentorFeedbackInput = {
	targetRole: MentorFeedbackTargetRole
	category: MentorFeedbackCategory
	comment: string
}

export type SubmitMentorFeedbackResult = { ok: true } | { ok: false; error: string }

export async function submitMentorFeedbackAction(
	input: SubmitMentorFeedbackInput,
): Promise<SubmitMentorFeedbackResult> {
	const user = await getCurrentUser()
	if (!user || user.role !== 'student' || !user.profileId) {
		return { ok: false, error: 'Нет доступа' }
	}

	const student = await getStudentById(user.profileId)
	if (!student) {
		return { ok: false, error: 'Студент не найден' }
	}

	const group = await getGroupById(student.groupId)
	if (!group) {
		return { ok: false, error: 'Группа не найдена' }
	}

	const targetId =
		input.targetRole === 'mentor' ? group.mentor.id : group.support.id

	await createMentorFeedback({
		studentId: student.id,
		groupId: group.id,
		targetRole: input.targetRole,
		targetId,
		category: input.category,
		comment: input.comment.trim(),
	})

	revalidatePath('/manager/feedback')
	revalidatePath('/director/feedback')

	return { ok: true }
}
