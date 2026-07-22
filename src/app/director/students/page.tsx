/** Раздел студентов директора: сводка, должники, риск по учёбе. */

import { getGroups } from '@/entities/group'
import { getHomeworks } from '@/entities/homework'
import { getLessons } from '@/entities/lesson'
import { getPayments } from '@/entities/payment'
import { getStudents, StudentsOverview } from '@/entities/student'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export default async function DirectorStudentsPage() {
	const today = todayValue()

	const [students, groups, lessons, homeworks, payments] = await Promise.all([
		getStudents(),
		getGroups(),
		getLessons(),
		getHomeworks(),
		getPayments(),
	])

	return (
		<StudentsOverview
			students={students}
			groups={groups}
			lessons={lessons}
			homeworks={homeworks}
			payments={payments}
			today={today}
			studentProfileBasePath='/director/students'
		/>
	)
}
