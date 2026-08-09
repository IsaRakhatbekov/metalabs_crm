'use server'

/**
 * Живёт в app/, не в entities/group/api/ — та же причина, что и у
 * archiveGroupAction.ts рядом: entities/group не может зависеть от
 * features/auth (см. FSD-аудит 2026-08-06).
 *
 * Раньше GroupDetailsClient.tsx звал updateGroup() из entities/group напрямую
 * из клиента — рабочая функция без 'use server' и без проверки прав. На моках
 * это уже было тихим багом (правка мутировала копию groupsMock, собранную в
 * браузерный бандл, а не серверный инстанс — router.refresh() не видел
 * изменений). А когда бэкенд включит настоящую авторизацию, такой вызов
 * вообще не сможет приложить токен (он лежит в httpOnly-cookie, недоступной
 * из браузерного JS) — см. project-metalabs-backend-dev-tasks.
 */

import { revalidatePath } from 'next/cache'
import { updateGroup } from '@/entities/group'
import type { GroupFull, UpdateGroupInput } from '@/entities/group'
import { getCurrentUser } from '@/features/auth'

export async function updateGroupAction(
	id: string,
	input: UpdateGroupInput,
): Promise<GroupFull | null> {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' && reviewer.role !== 'manager')
	) {
		return null
	}

	const updated = await updateGroup(id, input)

	if (!updated) {
		return null
	}

	revalidatePath('/director/groups')
	revalidatePath(`/director/groups/${id}`)
	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${id}`)

	return updated
}
