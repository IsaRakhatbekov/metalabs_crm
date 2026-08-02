'use server'

/**
 * Живёт в app/, не в entities/group/api/: нужна проверка уровня доступа
 * менеджера (entities/employee), а entities/employee уже зависит от
 * entities/group (EmployeeGroupInfo, groupsMock) — обратный импорт из
 * entities/group туда же дал бы циклическую зависимость. app/ может
 * безопасно опираться на обе сущности сразу.
 */

import { revalidatePath } from 'next/cache'
import { deleteGroup } from '@/entities/group'
import { isRestrictedManagerAccess } from '@/entities/employee'
import { getCurrentUser } from '@/features/auth'

export type DeleteGroupActionResult =
	| { ok: true }
	| { ok: false; error: string }

export async function deleteGroupAction(
	id: string,
): Promise<DeleteGroupActionResult> {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' && reviewer.role !== 'manager')
	) {
		return { ok: false, error: 'Нет доступа' }
	}
	if (reviewer.role === 'manager' && (await isRestrictedManagerAccess(reviewer))) {
		return { ok: false, error: 'Недостаточно прав — обратитесь к директору' }
	}

	try {
		const deleted = await deleteGroup(id)

		if (!deleted) {
			return { ok: false, error: 'Группа не найдена' }
		}

		revalidatePath('/manager/groups')
		revalidatePath(`/manager/groups/${id}`)

		return { ok: true }
	} catch (error) {
		const message =
			error instanceof Error ? error.message : 'Не удалось удалить группу'
		return { ok: false, error: message }
	}
}
