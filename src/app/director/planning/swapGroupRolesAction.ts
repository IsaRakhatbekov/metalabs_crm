'use server'

/**
 * Своп ментора/саппорта между двумя группами: конфликты (excludeGroupIds
 * на обе группы сразу) проверяет клиент по свежим данным перед вызовом —
 * тот же паттерн, что handleSave/handleCreate в GroupDetailsClient уже
 * используют для обычного редактирования группы.
 */

import { revalidatePath } from 'next/cache'
import { getGroupById, updateGroup } from '@/entities/group'
import { getCurrentUser } from '@/features/auth'
import { buildGroupRolePatch, type GroupRole } from './groupRolePatch'

export type SwapGroupRolesResult =
	| { ok: true }
	| { ok: false; error: string }

export async function swapGroupRolesAction(
	groupAId: string,
	groupBId: string,
	role: GroupRole,
): Promise<SwapGroupRolesResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	if (groupAId === groupBId) {
		return { ok: false, error: 'Выберите две разные группы' }
	}

	const [groupA, groupB] = await Promise.all([
		getGroupById(groupAId),
		getGroupById(groupBId),
	])
	if (!groupA || !groupB) {
		return { ok: false, error: 'Группа не найдена' }
	}

	const [updatedA, updatedB] = await Promise.all([
		updateGroup(groupAId, buildGroupRolePatch(role, groupB[role])),
		updateGroup(groupBId, buildGroupRolePatch(role, groupA[role])),
	])
	if (!updatedA || !updatedB) {
		return { ok: false, error: 'Не удалось поменять местами' }
	}

	revalidatePath('/director/planning')

	return { ok: true }
}
