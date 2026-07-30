'use server'

/**
 * Удаление студента с фиксацией причины ухода (Шаг 5 плана правок):
 * перед удалением сохраняем снимок в leave-record — сам студент затем
 * удаляется как раньше (hard delete), но причина остаётся для аналитики директора.
 */

import { revalidatePath } from 'next/cache'
import { getGroupById } from '@/entities/group'
import {
	createLeaveReason,
	getLeaveReasonById,
} from '@/entities/leave-reason'
import { createLeaveRecord } from '@/entities/leave-record'
import { getUserById } from '@/entities/user'
import { getSession } from '@/shared/lib/session'
import { deleteStudent, getStudentById } from './studentApi'

const NEW_REASON = '__new__'

export type DeleteStudentInput = {
	reasonId: string
	newReasonLabel?: string
	comment?: string
}

export type DeleteStudentResult = { ok: true } | { ok: false; error: string }

export async function deleteStudentAction(
	id: string,
	input: DeleteStudentInput,
): Promise<DeleteStudentResult> {
	const session = await getSession()
	const reviewer = session ? await getUserById(session.userId) : null
	if (!reviewer) {
		return { ok: false, error: 'Нет доступа' }
	}

	const previous = await getStudentById(id)
	if (!previous) {
		return { ok: false, error: 'Студент не найден' }
	}

	let reasonId = input.reasonId
	let reasonLabel = ''

	if (reasonId === NEW_REASON) {
		const label = (input.newReasonLabel ?? '').trim()
		if (!label) {
			return { ok: false, error: 'Укажите новую причину' }
		}
		const created = await createLeaveReason({ label })
		reasonId = created.id
		reasonLabel = created.label
	} else {
		const reason = await getLeaveReasonById(reasonId)
		if (!reason) {
			return { ok: false, error: 'Выберите причину ухода' }
		}
		reasonLabel = reason.label
	}

	const group = await getGroupById(previous.groupId)

	await createLeaveRecord({
		targetType: 'student',
		targetId: previous.id,
		targetName: previous.fullName,
		contextLabel: group?.name ?? previous.groupId,
		reasonId,
		reasonLabel,
		comment: input.comment?.trim() || null,
		recordedBy: reviewer.id,
	})

	const deleted = await deleteStudent(id)

	if (!deleted) {
		return { ok: false, error: 'Не удалось удалить студента' }
	}

	revalidatePath('/manager/students')
	revalidatePath(`/manager/students/${id}`)
	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${previous.groupId}`)
	revalidatePath('/director/reports/leaves')

	return { ok: true }
}
