'use server'

/** Менеджер (или директор) ставит задачу СММ-специалисту. */

import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { createMarketingTask } from './marketingTaskApi'

export type CreateMarketingTaskResult = { ok: true } | { ok: false; error: string }

export async function createMarketingTaskAction(
	title: string,
	description: string,
): Promise<CreateMarketingTaskResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || (reviewer.role !== 'director' && reviewer.role !== 'manager')) {
		return { ok: false, error: 'Нет доступа' }
	}

	if (!title.trim()) {
		return { ok: false, error: 'Укажите название задачи' }
	}

	await createMarketingTask({
		title: title.trim(),
		description: description.trim(),
		createdBy: reviewer.id,
		createdByName: reviewer.fullName,
	})

	revalidatePath('/manager/marketing-tasks')
	revalidatePath('/marketing')

	return { ok: true }
}
