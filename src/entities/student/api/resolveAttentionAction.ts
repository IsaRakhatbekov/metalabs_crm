'use server'

/**
 * Отмечает эпизод пропусков подряд у студента решённым: сотрудник созвонился
 * со студентом и разобрался. Пока не начнётся новый эпизод (пропусков подряд
 * станет больше, чем было на момент отметки), студент не показывается в
 * виджетах «Пропустили подряд» / «Нужно внимание».
 */

import { revalidatePath } from 'next/cache'
import {
	createAttentionResolution,
	type AttentionResolutionFull,
} from '@/entities/attention-resolution'
import { getGroupById } from '@/entities/group'
import { calcConsecutiveMissedLessons, getLessonsByGroupId } from '@/entities/lesson'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { RISK_MISSED_LESSONS } from '../model/buildAttentionOverview'
import { getStudentById } from './studentApi'

export type ResolveAttentionActionResult =
	| { ok: true; resolution: AttentionResolutionFull }
	| { ok: false; error: string }

export async function resolveAttentionAction(
	studentId: string,
): Promise<ResolveAttentionActionResult> {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' &&
			reviewer.role !== 'manager' &&
			reviewer.role !== 'support' &&
			reviewer.role !== 'mentor')
	) {
		return { ok: false, error: 'Нет доступа' }
	}

	const student = await getStudentById(studentId)
	if (!student) {
		return { ok: false, error: 'Студент не найден' }
	}

	const group = await getGroupById(student.groupId)

	/** Ментор/саппорт — только свои группы, как везде в проекте (директор/менеджер — без ограничения). */
	if (reviewer.role === 'mentor' || reviewer.role === 'support') {
		const isOwnGroup =
			group?.mentor.id === reviewer.profileId ||
			group?.support.id === reviewer.profileId
		if (!isOwnGroup) {
			return { ok: false, error: 'Нет доступа' }
		}
	}

	const lessons = group ? await getLessonsByGroupId(group.id) : []
	const consecutiveMissedLessons = calcConsecutiveMissedLessons(studentId, lessons)

	if (consecutiveMissedLessons < RISK_MISSED_LESSONS) {
		return { ok: false, error: 'У студента сейчас нет пропусков подряд' }
	}

	const resolution = await createAttentionResolution({
		studentId,
		consecutiveMissedLessonsAtResolution: consecutiveMissedLessons,
		resolvedBy: reviewer.id,
		resolvedByName: reviewer.fullName,
		comment: null,
	})

	revalidatePath('/manager')
	revalidatePath('/support')
	revalidatePath('/mentor')
	revalidatePath(`/manager/students/${studentId}`)
	revalidatePath(`/support/students/${studentId}`)
	revalidatePath(`/mentor/students/${studentId}`)
	revalidatePath(`/director/students/${studentId}`)

	return { ok: true, resolution }
}
