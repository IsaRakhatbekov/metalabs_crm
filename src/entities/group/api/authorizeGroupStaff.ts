/**
 * Общая проверка доступа к действиям над конкретной группой (уроки, ДЗ,
 * посещаемость). Не экспортируется из entities/group/index.ts (публичного
 * барреля) — как и getCurrentUser, использует next/headers и должна
 * импортироваться только напрямую из server action файлов, иначе next/headers
 * протащится в клиентский бандл через сущности, которые импортируют барр
 * entities/group (см. комментарий в entities/user/api/getCurrentUser.ts).
 *
 * Директор — всегда. Менеджер нигде в проекте не привязан к конкретным
 * группам (нет managerId на GroupFull) — тоже всегда. Ментор/саппорт —
 * только их собственная группа (group.mentor.id / group.support.id), как
 * везде в проекте (см. SupportStudentDetailsPage/MentorStudentDetailsPage).
 */

import { getCurrentUser } from '@/entities/user/api/getCurrentUser'
import { getGroupById } from './groupApi'

export type AuthorizeGroupStaffResult =
	| { ok: true }
	| { ok: false; error: string }

export async function authorizeGroupStaff(
	groupId: string,
): Promise<AuthorizeGroupStaffResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer) {
		return { ok: false, error: 'Нет доступа' }
	}

	if (reviewer.role === 'director' || reviewer.role === 'manager') {
		return { ok: true }
	}

	if (reviewer.role !== 'mentor' && reviewer.role !== 'support') {
		return { ok: false, error: 'Нет доступа' }
	}

	const group = await getGroupById(groupId)
	if (!group) {
		return { ok: false, error: 'Группа не найдена' }
	}

	const isOwnGroup =
		group.mentor.id === reviewer.profileId ||
		group.support.id === reviewer.profileId
	if (!isOwnGroup) {
		return { ok: false, error: 'Нет доступа' }
	}

	return { ok: true }
}
