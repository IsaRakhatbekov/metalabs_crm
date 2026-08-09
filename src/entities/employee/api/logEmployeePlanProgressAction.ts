'use server'

/** Менеджер фиксирует единицу прогресса по своему плану (например, записался студент). */

import { revalidatePath } from 'next/cache'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { getEmployeeById, logEmployeePlanProgress } from './employeeApi'

export type LogEmployeePlanProgressResult =
	| { ok: true }
	| { ok: false; error: string }

export async function logEmployeePlanProgressAction(input: {
	employeeId: string
	planId: string
	note?: string
}): Promise<LogEmployeePlanProgressResult> {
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

	try {
		await logEmployeePlanProgress(employee.id, input.planId, {
			note: input.note,
			loggedBy: reviewer.profileId ?? reviewer.id,
		})

		revalidatePath('/manager')
		revalidatePath('/director/employees')
		revalidatePath(`/director/employees/${employee.id}`)

		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error:
				error instanceof Error ? error.message : 'Не удалось зафиксировать прогресс',
		}
	}
}
