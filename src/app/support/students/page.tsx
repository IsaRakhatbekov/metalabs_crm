/** Список студентов своих групп для кабинета саппорта. */

import { getGroups } from '@/entities/group'
import { getStudents, StudentsBoard } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'

export default async function SupportStudentsPage() {
	const [user, students, groups] = await Promise.all([
		getCurrentUser(),
		getStudents(),
		getGroups(),
	])

	const myGroupIds = new Set(
		groups
			.filter(group => group.support.id === user?.profileId)
			.map(group => group.id),
	)

	const myStudents = students.filter(student => myGroupIds.has(student.groupId))
	const groupById = new Map(groups.map(group => [group.id, group.name]))

	return (
		<section>
			<StudentsBoard
				students={myStudents}
				groupById={groupById}
				studentBasePath='/support/students'
			/>
		</section>
	)
}
