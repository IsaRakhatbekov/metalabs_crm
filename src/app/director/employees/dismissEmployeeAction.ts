'use server'

/**
 * Увольнение сотрудника с фиксацией причины ухода (Шаг 5 плана правок):
 * причина выбирается из общего справочника (или создаётся на лету) и сохраняется
 * в leave-record — тот же лог, что и для удаления студента, для аналитики директора.
 */

import { revalidatePath } from 'next/cache'
import { getEmployeeById, updateEmployee } from '@/entities/employee'
import {
	createLeaveReason,
	getLeaveReasonById,
} from '@/entities/leave-reason'
import { createLeaveRecord } from '@/entities/leave-record'
import { getPositionById } from '@/entities/position'
import { getUserByProfileId, updateAuthUser } from '@/entities/user'
import { getCurrentUser } from '@/features/auth'

const NEW_REASON = '__new__'

export type DismissEmployeeActionResult =
	| { ok: true }
	| { ok: false; error: string }

export async function dismissEmployeeAction(input: {
	employeeId: string
	reasonId: string
	newReasonLabel?: string
	comment?: string
}): Promise<DismissEmployeeActionResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const employee = await getEmployeeById(input.employeeId)
	if (!employee) {
		return { ok: false, error: 'Сотрудник не найден' }
	}

	if (employee.status === 'archived') {
		return { ok: false, error: 'Сотрудник уже уволен' }
	}

	let reasonId = input.reasonId
	let reasonLabel = ''

	if (reasonId === NEW_REASON) {
		const label = (input.newReasonLabel ?? '').trim()
		if (!label) {
			return { ok: false, error: 'Укажите новую причину' }
		}
		const created = await createLeaveReason({ label, targetType: 'employee' })
		reasonId = created.id
		reasonLabel = created.label
	} else {
		const reason = await getLeaveReasonById(reasonId)
		if (!reason) {
			return { ok: false, error: 'Выберите причину увольнения' }
		}
		reasonLabel = reason.label
	}

	try {
		const position = await getPositionById(employee.positionId)

		await createLeaveRecord({
			targetType: 'employee',
			targetId: employee.id,
			targetName: employee.fullName,
			contextLabel: position?.name ?? '',
			reasonId,
			reasonLabel,
			comment: input.comment?.trim() || null,
			recordedBy: reviewer.id,
		})

		await updateEmployee(input.employeeId, {
			status: 'archived',
		})

		const authUser = await getUserByProfileId(input.employeeId)
		if (authUser) {
			await updateAuthUser(authUser.id, { status: 'disabled' })
		}

		revalidatePath('/director/employees')
		revalidatePath(`/director/employees/${input.employeeId}`)
		revalidatePath('/manager/employees')
		revalidatePath('/director/reports/leaves')

		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось уволить сотрудника'
		return { ok: false, error: message }
	}
}
