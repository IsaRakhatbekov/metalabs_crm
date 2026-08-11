'use server'

/**
 * Отмечает эпизод риска у студента решённым: сотрудник созвонился со студентом
 * (пропуски подряд, общая посещаемость или несданные ДЗ — любая причина, из-за
 * которой он попал в «Критично»/«Внимание») и разобрался. Пока ни один из трёх
 * показателей не станет хуже, чем был на момент отметки, студент не показывается
 * в виджетах «Пропустили подряд» / «Нужно внимание».
 */

import { revalidatePath } from 'next/cache'
import {
	createAttentionResolution,
	type AttentionResolutionFull,
} from '@/entities/attention-resolution'
import { getGroupById } from '@/entities/group'
import { calcMissedHomework, getHomeworksByGroupId } from '@/entities/homework'
import {
	calcConsecutiveMissedLessons,
	calcStudentAttendanceCounts,
	getLessonsByGroupId,
} from '@/entities/lesson'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { RISK_MISSED_HOMEWORK, RISK_MISSED_LESSONS } from '../model/buildAttentionOverview'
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

	const [lessons, homeworks] = group
		? await Promise.all([
				getLessonsByGroupId(group.id),
				getHomeworksByGroupId(group.id),
			])
		: [[], []]
	const consecutiveMissedLessons = calcConsecutiveMissedLessons(studentId, lessons)
	const attendanceCounts = calcStudentAttendanceCounts(studentId, lessons)
	const missedLessons = attendanceCounts.total - attendanceCounts.present
	const missedHomework = calcMissedHomework(studentId, homeworks).missed

	const isAtRisk =
		consecutiveMissedLessons >= RISK_MISSED_LESSONS ||
		missedLessons >= RISK_MISSED_LESSONS ||
		missedHomework >= RISK_MISSED_HOMEWORK

	if (!isAtRisk) {
		return { ok: false, error: 'У студента сейчас нет поводов для внимания' }
	}

	const resolution = await createAttentionResolution({
		studentId,
		consecutiveMissedLessonsAtResolution: consecutiveMissedLessons,
		missedLessonsAtResolution: missedLessons,
		missedHomeworkAtResolution: missedHomework,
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
