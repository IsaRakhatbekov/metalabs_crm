'use server'

/**
 * Отчисление студента с фиксацией причины ухода (Шаг 5 плана правок) —
 * мягкое: сохраняем снимок в leave-record, затем меняем status на 'expelled'
 * (как dismissEmployeeAction у сотрудников — 'archived'), history (оплаты/ДЗ/
 * посещаемость) не трогаем.
 */

import { revalidatePath } from 'next/cache'
import { isRestrictedManagerAccess } from '@/entities/employee'
import { getGroupById } from '@/entities/group'
import {
	createLeaveReason,
	getLeaveReasonById,
} from '@/entities/leave-reason'
import { createLeaveRecord } from '@/entities/leave-record'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { getStudentById, updateStudent } from './studentApi'

const NEW_REASON = '__new__'

export type ExpelStudentInput = {
	reasonId: string
	newReasonLabel?: string
	comment?: string
}

export type ExpelStudentActionResult =
	| { ok: true }
	| { ok: false; error: string }

export async function expelStudentAction(
	id: string,
	input: ExpelStudentInput,
): Promise<ExpelStudentActionResult> {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' && reviewer.role !== 'manager')
	) {
		return { ok: false, error: 'Нет доступа' }
	}
	if (reviewer.role === 'manager' && (await isRestrictedManagerAccess(reviewer))) {
		return { ok: false, error: 'Недостаточно прав — обратитесь к директору' }
	}

	const previous = await getStudentById(id)
	if (!previous) {
		return { ok: false, error: 'Студент не найден' }
	}
	if (previous.status === 'expelled') {
		return { ok: false, error: 'Студент уже отчислен' }
	}

	let reasonId = input.reasonId
	let reasonLabel = ''

	if (reasonId === NEW_REASON) {
		const label = (input.newReasonLabel ?? '').trim()
		if (!label) {
			return { ok: false, error: 'Укажите новую причину' }
		}
		const created = await createLeaveReason({ label, targetType: 'student' })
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

	const updated = await updateStudent(id, { status: 'expelled' })

	if (!updated) {
		return { ok: false, error: 'Не удалось отчислить студента' }
	}

	revalidatePath('/manager/students')
	revalidatePath(`/manager/students/${id}`)
	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${previous.groupId}`)
	revalidatePath('/director/students')
	revalidatePath(`/director/students/${id}`)
	revalidatePath('/director/groups')
	revalidatePath(`/director/groups/${previous.groupId}`)
	revalidatePath('/director/reports/leaves')

	return { ok: true }
}
