'use server'

/**
 * Живёт в app/, не в entities/group/api/: нужна проверка уровня доступа
 * менеджера (entities/employee), а entities/group уже зависит от
 * entities/employee через group.mentor/support — обратный импорт из
 * entities/group туда же дал бы циклическую зависимость. app/ может
 * безопасно опираться на обе сущности сразу.
 *
 * Архивирование, а не удаление: вся история группы (студенты, уроки, ДЗ,
 * портфолио) обязана храниться 5 лет (см. project-metalabs-client-backlog
 * пункты ST10/PAY9) — физически удалять группу со всем содержимым нельзя.
 * Тот же принцип, что уже применён к студенту (expelStudentAction — status:
 * 'expelled') и сотруднику (dismissEmployeeAction — status: 'archived').
 * Архивная группа просто перестаёт быть "активной" операционно — но её
 * classroomId освобождается для новых групп (findGroupsUsingClassroom
 * учитывает только active/planned), а вся история остаётся доступной всем,
 * у кого был к ней доступ.
 */

import { revalidatePath } from 'next/cache'
import { updateGroup } from '@/entities/group'
import { isRestrictedManagerAccess } from '@/entities/employee'
import { getCurrentUser } from '@/features/auth'

export type ArchiveGroupActionResult =
	| { ok: true }
	| { ok: false; error: string }

export async function archiveGroupAction(
	id: string,
): Promise<ArchiveGroupActionResult> {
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

	const updated = await updateGroup(id, { status: 'archived' })

	if (!updated) {
		return { ok: false, error: 'Группа не найдена' }
	}

	revalidatePath('/director/groups')
	revalidatePath(`/director/groups/${id}`)
	revalidatePath('/manager/groups')
	revalidatePath(`/manager/groups/${id}`)
	revalidatePath('/mentor/groups')
	revalidatePath(`/mentor/groups/${id}`)
	revalidatePath('/support/groups')
	revalidatePath(`/support/groups/${id}`)

	return { ok: true }
}
