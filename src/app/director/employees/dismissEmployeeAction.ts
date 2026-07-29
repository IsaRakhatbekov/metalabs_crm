'use server'

import { revalidatePath } from 'next/cache'
import { getEmployeeById, updateEmployee } from '@/entities/employee'
import { getUserByProfileId, updateAuthUser } from '@/entities/user'
import { getCurrentUser } from '@/features/auth'

export type DismissEmployeeActionResult =
	| { ok: true }
	| { ok: false; error: string }

export async function dismissEmployeeAction(input: {
	employeeId: string
	reason: string
}): Promise<DismissEmployeeActionResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const reason = input.reason.trim()
	if (!reason) {
		return { ok: false, error: 'Укажите причину увольнения' }
	}

	const employee = await getEmployeeById(input.employeeId)
	if (!employee) {
		return { ok: false, error: 'Сотрудник не найден' }
	}

	if (employee.status === 'archived') {
		return { ok: false, error: 'Сотрудник уже уволен' }
	}

	try {
		await updateEmployee(input.employeeId, {
			status: 'archived',
			dismissReason: reason,
		})

		const authUser = await getUserByProfileId(input.employeeId)
		if (authUser) {
			await updateAuthUser(authUser.id, { status: 'disabled' })
		}

		revalidatePath('/director/employees')
		revalidatePath('/manager/employees')

		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось уволить сотрудника'
		return { ok: false, error: message }
	}
}
