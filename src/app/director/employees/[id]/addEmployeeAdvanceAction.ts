'use server'

import { revalidatePath } from 'next/cache'
import { addEmployeeAdvance, getEmployeeById } from '@/entities/employee'
import { getCurrentUser } from '@/features/auth'

export type AddEmployeeAdvanceResult =
	| { ok: true }
	| { ok: false; error: string }

export async function addEmployeeAdvanceAction(input: {
	employeeId: string
	amount: string
	note?: string
}): Promise<AddEmployeeAdvanceResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const employee = await getEmployeeById(input.employeeId)
	if (!employee || employee.status === 'archived') {
		return { ok: false, error: 'Сотрудник не найден' }
	}

	const amount = Number(input.amount.trim().replace(/\D/g, ''))
	if (!Number.isFinite(amount) || amount <= 0) {
		return { ok: false, error: 'Укажите сумму аванса' }
	}

	try {
		await addEmployeeAdvance(employee.id, {
			amount,
			note: input.note,
		})

		revalidatePath('/director/employees')
		revalidatePath(`/director/employees/${employee.id}`)

		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error:
				error instanceof Error ? error.message : 'Не удалось зафиксировать аванс',
		}
	}
}
