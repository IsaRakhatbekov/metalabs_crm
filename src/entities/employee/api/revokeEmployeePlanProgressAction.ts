'use server'

/**
 * Откат записи прогресса плана = студент, которого посчитали, реально не
 * стал учиться — отчисляем его по-настоящему (тот же путь, что и в профиле
 * студента, с причиной из справочника «Причины ухода»), запись в отчёте
 * директора появится сама. Запись прогресса не удаляется, а помечается
 * причиной — история остаётся видна в самом плане.
 */

import { revalidatePath } from 'next/cache'
import { getLeaveReasonById } from '@/entities/leave-reason'
import { expelStudentAction } from '@/entities/student'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { getEmployeeById, revokeEmployeePlanProgress } from './employeeApi'

export type RevokeEmployeePlanProgressResult =
	| { ok: true }
	| { ok: false; error: string }

const NEW_REASON = '__new__'

export async function revokeEmployeePlanProgressAction(input: {
	employeeId: string
	planId: string
	progressId: string
	studentId: string
	reasonId: string
	newReasonLabel?: string
	comment?: string
}): Promise<RevokeEmployeePlanProgressResult> {
	const reviewer = await getCurrentUser()
	const isOwner =
		reviewer?.role === 'manager' && reviewer.profileId === input.employeeId
	if (!reviewer || (reviewer.role !== 'director' && !isOwner)) {
		return { ok: false, error: 'Нет доступа' }
	}

	const employee = await getEmployeeById(input.employeeId)
	if (!employee) {
		return { ok: false, error: 'Сотрудник не найден' }
	}

	if (!input.studentId) {
		return { ok: false, error: 'Выберите студента' }
	}

	let reasonLabel: string
	if (input.reasonId === NEW_REASON) {
		reasonLabel = (input.newReasonLabel ?? '').trim()
		if (!reasonLabel) {
			return { ok: false, error: 'Укажите новую причину' }
		}
	} else {
		const reason = await getLeaveReasonById(input.reasonId)
		if (!reason) {
			return { ok: false, error: 'Выберите причину ухода' }
		}
		reasonLabel = reason.label
	}

	const expelResult = await expelStudentAction(input.studentId, {
		reasonId: input.reasonId,
		newReasonLabel: input.newReasonLabel,
		comment: input.comment,
	})
	if (!expelResult.ok) {
		return { ok: false, error: expelResult.error }
	}

	try {
		await revokeEmployeePlanProgress(
			employee.id,
			input.planId,
			input.progressId,
			reasonLabel,
		)

		revalidatePath('/manager')
		revalidatePath('/director/employees')
		revalidatePath(`/director/employees/${employee.id}`)

		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Не удалось откатить запись',
		}
	}
}
