'use server'

/** Живёт в app/: нужны и entities/group, и entities/employee сразу — как archiveGroupAction. */

import { revalidatePath } from 'next/cache'
import { updateGroup } from '@/entities/group'
import { getEmployeeById } from '@/entities/employee'
import { getCurrentUser } from '@/features/auth'
import { buildGroupRolePatch, type GroupRole } from './groupRolePatch'

export type ReassignGroupRoleResult =
	| { ok: true }
	| { ok: false; error: string }

export async function reassignGroupRoleAction(
	groupId: string,
	role: GroupRole,
	employeeId: string,
): Promise<ReassignGroupRoleResult> {
	const reviewer = await getCurrentUser()
	if (!reviewer || reviewer.role !== 'director') {
		return { ok: false, error: 'Нет доступа' }
	}

	const employee = await getEmployeeById(employeeId)
	if (!employee) {
		return { ok: false, error: 'Сотрудник не найден' }
	}

	const updated = await updateGroup(
		groupId,
		buildGroupRolePatch(role, { id: employee.id, name: employee.fullName }),
	)
	if (!updated) {
		return { ok: false, error: 'Группа не найдена' }
	}

	revalidatePath('/director/planning')

	return { ok: true }
}
