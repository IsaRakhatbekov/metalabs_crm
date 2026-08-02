/**
 * Текущий залогиненный пользователь по cookie-сессии.
 * Отдельно от authActions.ts: тот файл тянет entities/group, entities/payment,
 * entities/student (для регистрации) — а getCurrentUser нужен именно этим
 * сущностям для проверки прав в своих server actions, так что вынесен в
 * файл без обратных зависимостей на них (иначе — циклический импорт).
 */

import type { AuthUser } from '@/entities/user'
import { getUserById } from '@/entities/user'
import { getSession } from '@/shared/lib/session'

export async function getCurrentUser(): Promise<AuthUser | null> {
	const session = await getSession()
	if (!session) return null

	const user = await getUserById(session.userId)
	if (!user || user.status !== 'active') return null

	return user
}
