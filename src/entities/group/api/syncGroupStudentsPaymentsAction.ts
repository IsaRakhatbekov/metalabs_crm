'use server'

/** После смены цены группы — проставить amount студентам группы. */

import { revalidatePath } from 'next/cache'
import { getGroupById } from '@/entities/group'
import { syncPaymentsAmountForStudents } from '@/entities/payment'
import { getStudents } from '@/entities/student'
/** getCurrentUser — напрямую из api/, не из барреля entities/user: см. комментарий в самом файле. */
import { getCurrentUser } from '@/entities/user/api/getCurrentUser'

export async function syncGroupStudentsPaymentsAction(
	groupId: string,
): Promise<void> {
	const reviewer = await getCurrentUser()
	if (
		!reviewer ||
		(reviewer.role !== 'director' && reviewer.role !== 'manager')
	) {
		return
	}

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
