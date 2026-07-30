/** Список студентов своих групп для кабинета ментора. */

import { getGroups } from '@/entities/group'
import { getStudents, StudentsBoard } from '@/entities/student'

/** Пока нет авторизации — фиксированный ментор из моков. */
const CURRENT_MENTOR_ID = 'user-m1'

export default async function MentorStudentsPage() {
	const [students, groups] = await Promise.all([getStudents(), getGroups()])

	const myGroupIds = new Set(
		groups
			.filter(group => group.mentor.id === CURRENT_MENTOR_ID)
			.map(group => group.id),
	)

	const myStudents = students.filter(student => myGroupIds.has(student.groupId))
	const groupById = new Map(groups.map(group => [group.id, group.name]))

	return (
		<section>
			<StudentsBoard
				students={myStudents}
				groupById={groupById}
				studentBasePath='/mentor/students'
			/>
		</section>
	)
}
