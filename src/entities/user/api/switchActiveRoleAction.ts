'use server'

/** Переключение активной роли у мультиролевого пользователя (напр. директор ⇄ ментор). */

import { getCurrentUser } from './getCurrentUser'
import { homePathForRole, updateAuthUser } from './userApi'
import type { UserRole } from '../model/types'

export type SwitchActiveRoleResult =
	| { ok: true; redirectTo: string }
	| { ok: false; error: string }

export async function switchActiveRoleAction(
	nextRole: UserRole,
): Promise<SwitchActiveRoleResult> {
	const user = await getCurrentUser()
	if (!user) {
		return { ok: false, error: 'Нет доступа' }
	}

	if (!user.roles.includes(nextRole)) {
		return { ok: false, error: 'Эта роль вам не назначена' }
	}

	if (nextRole === user.role) {
		return { ok: true, redirectTo: homePathForRole(nextRole) }
	}

	const nextProfileId = user.roleProfiles?.[nextRole] ?? null
	const updated = await updateAuthUser(user.id, {
		role: nextRole,
		profileId: nextProfileId,
	})

	if (!updated) {
		return { ok: false, error: 'Не удалось переключить роль' }
	}

	return { ok: true, redirectTo: homePathForRole(nextRole) }
}
