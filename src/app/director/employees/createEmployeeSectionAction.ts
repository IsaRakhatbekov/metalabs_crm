'use server'

import { revalidatePath } from 'next/cache'
import { createEmployeeSection } from '@/entities/employee-section'
import { getCurrentUser } from '@/features/auth'

export type CreateEmployeeSectionActionResult =
	| { ok: true }
	| { ok: false; error: string }

export async function createEmployeeSectionAction(input: {
	name: string
}): Promise<CreateEmployeeSectionActionResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const name = input.name.trim()
	if (!name) {
		return { ok: false, error: 'Укажите название раздела' }
	}

	try {
		await createEmployeeSection({ name })

		revalidatePath('/director/employees')
		revalidatePath('/manager/employees')

		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось создать раздел'
		return { ok: false, error: message }
	}
}
