'use server'

import { revalidatePath } from 'next/cache'
import { getEmployeeById, markEmployeePlanFulfilled } from '@/entities/employee'
import { getCurrentUser } from '@/features/auth'

export type MarkEmployeePlanFulfilledResult =
	| { ok: true }
	| { ok: false; error: string }

export async function markEmployeePlanFulfilledAction(input: {
	employeeId: string
	planId: string
}): Promise<MarkEmployeePlanFulfilledResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const employee = await getEmployeeById(input.employeeId)
	if (!employee) {
		return { ok: false, error: 'Сотрудник не найден' }
	}

	try {
		await markEmployeePlanFulfilled(employee.id, input.planId)

		revalidatePath(`/director/employees/${employee.id}`)

		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error:
				error instanceof Error
					? error.message
					: 'Не удалось отметить план выполненным',
		}
	}
}
