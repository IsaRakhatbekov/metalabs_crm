/** Список студентов своих групп для кабинета саппорта. */

import { getGroups } from '@/entities/group'
import { getStudents, StudentsBoard } from '@/entities/student'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

export default async function SupportStudentsPage() {
	const [students, groups] = await Promise.all([getStudents(), getGroups()])

	const myGroupIds = new Set(
		groups
			.filter(group => group.support.id === CURRENT_SUPPORT_ID)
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
