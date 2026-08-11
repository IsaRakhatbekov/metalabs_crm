'use server'

/** СММ отмечает задачу от менеджера выполненной. */

import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { completeMarketingTask } from './marketingTaskApi'

export type CompleteMarketingTaskResult = { ok: true } | { ok: false; error: string }

export async function completeMarketingTaskAction(
	taskId: string,
): Promise<CompleteMarketingTaskResult> {
	const user = await getCurrentUser()
	if (!user || user.role !== 'marketing') {
		return { ok: false, error: 'Нет доступа' }
	}

	const updated = await completeMarketingTask(taskId)
	if (!updated) {
		return { ok: false, error: 'Задача не найдена' }
	}

	revalidatePath('/marketing')
	revalidatePath('/manager/marketing-tasks')

	return { ok: true }
}
