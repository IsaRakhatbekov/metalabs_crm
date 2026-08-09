/**
 * Текущий залогиненный пользователь по cookie-сессии.
 * Живёт в entities/user (не в features/auth): нужен другим entity-слоям
 * (expense/payment/student и т.д.) для проверки прав в своих server actions,
 * а entities не может зависеть от features — только от entities/shared.
 *
 * НЕ реэкспортируется из entities/user/index.ts (паблик-баррела): этот файл
 * тянет shared/lib/session → next/headers (серверный-only API), а баррель
 * entities/user уже импортируется кодом, реэкспортируемым в клиентские
 * бандлы (entities/employee/api/employeeApi.ts → entities/employee/index.ts
 * → клиентские компоненты). Если добавить getCurrentUser в баррель, next/headers
 * протащится в клиентский бандл через транзитивный граф импортов и билд упадёт.
 * Импортировать только напрямую: '@/entities/user/api/getCurrentUser'.
 */

import type { AuthUser } from '../model/types'
import { getUserById } from './userApi'
import { getSession } from '@/shared/lib/session'

export async function getCurrentUser(): Promise<AuthUser | null> {
	const session = await getSession()
	if (!session) return null

	const user = await getUserById(session.userId)
	if (!user || user.status !== 'active') return null

	return user
}
