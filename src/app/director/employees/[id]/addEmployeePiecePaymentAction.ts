'use server'

import { revalidatePath } from 'next/cache'
import { addEmployeePiecePayment, getEmployeeById } from '@/entities/employee'
import { getCurrentUser } from '@/features/auth'

export type AddEmployeePiecePaymentResult =
	| { ok: true }
	| { ok: false; error: string }

export async function addEmployeePiecePaymentAction(input: {
	employeeId: string
	amount: string
	note?: string
}): Promise<AddEmployeePiecePaymentResult> {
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
		return { ok: false, error: 'Укажите сумму выплаты' }
	}

	try {
		await addEmployeePiecePayment(employee.id, {
			amount,
			note: input.note,
		})

		revalidatePath('/director/employees')
		revalidatePath(`/director/employees/${employee.id}`)
		revalidatePath('/director/payments')

		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error:
				error instanceof Error ? error.message : 'Не удалось зафиксировать выплату',
		}
	}
}
