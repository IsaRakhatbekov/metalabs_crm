'use server'

/** После смены цены группы — проставить amount студентам группы. */

import { revalidatePath } from 'next/cache'
import { getGroupById } from '@/entities/group'
import { syncPaymentsAmountForStudents } from '@/entities/payment'
import { getStudents } from '@/entities/student'

export async function syncGroupStudentsPaymentsAction(
	groupId: string,
): Promise<void> {
	const group = await getGroupById(groupId)
	if (!group || group.price <= 0) return

	const students = await getStudents(groupId)
	await syncPaymentsAmountForStudents(
		students.map(student => student.id),
		group.price,
	)

	revalidatePath(`/manager/groups/${groupId}`)
	revalidatePath(`/director/groups/${groupId}`)
	revalidatePath('/manager/students')
	revalidatePath('/director/students')
	revalidatePath('/student/payment')
}
