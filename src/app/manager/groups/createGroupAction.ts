'use server'

/**
 * Живёт в app/, не в entities/group/api/ — та же причина, что у
 * archiveGroupAction.ts / updateGroupAction.ts: entities/group не может
 * зависеть от features/auth. Раньше GroupsPageClient.tsx звал createGroup()
 * напрямую из клиента (без 'use server' и без проверки прав) — тот же класс
 * проблемы, см. комментарий в updateGroupAction.ts.
 */

import { revalidatePath } from 'next/cache'
import { createGroup } from '@/entities/group'
import type { CreateGroupInput, GroupFull } from '@/entities/group'
import { getCurrentUser } from '@/features/auth'

export async function createGroupAction(
	input: CreateGroupInput,
): Promise<GroupFull> {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' && reviewer.role !== 'manager')
	) {
		throw new Error('Нет доступа')
	}

	const group = await createGroup(input)

	revalidatePath('/director/groups')
	revalidatePath('/manager/groups')

	return group
}
