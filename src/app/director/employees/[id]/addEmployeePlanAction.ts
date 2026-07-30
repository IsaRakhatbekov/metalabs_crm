'use server'

import { revalidatePath } from 'next/cache'
import { addEmployeePlan, getEmployeeById } from '@/entities/employee'
import { getCurrentUser } from '@/features/auth'

export type AddEmployeePlanResult =
	| { ok: true }
	| { ok: false; error: string }

export async function addEmployeePlanAction(input: {
	employeeId: string
	title: string
	targetValue: string
	description?: string
	bonusAmount: string
	deadline: string
}): Promise<AddEmployeePlanResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const employee = await getEmployeeById(input.employeeId)
	if (!employee || employee.status === 'archived') {
		return { ok: false, error: 'Сотрудник не найден' }
	}

	const title = input.title.trim()
	if (!title) {
		return { ok: false, error: 'Укажите название плана' }
	}

	const targetValue = Number(input.targetValue.trim().replace(/\D/g, ''))
	if (!Number.isFinite(targetValue) || targetValue <= 0) {
		return { ok: false, error: 'Укажите значение цели' }
	}

	const bonusAmount = Number(input.bonusAmount.trim().replace(/\D/g, ''))
	if (!Number.isFinite(bonusAmount) || bonusAmount < 0) {
		return { ok: false, error: 'Укажите сумму премии' }
	}

	if (!input.deadline.trim()) {
		return { ok: false, error: 'Укажите дедлайн плана' }
	}

	try {
		await addEmployeePlan(employee.id, {
			title,
			targetValue,
			description: input.description,
			bonusAmount,
			deadline: input.deadline,
		})

		revalidatePath(`/director/employees/${employee.id}`)

		return { ok: true }
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : 'Не удалось создать план',
		}
	}
}
