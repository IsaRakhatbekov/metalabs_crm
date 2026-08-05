/** Раздел студентов менеджера: сводка, должники. */

import { getGroups } from '@/entities/group'
import { getPayments } from '@/entities/payment'
import { getStudents, StudentsOverview } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

type ManagerStudentsPageProps = {
	searchParams: Promise<{ expelledStudent?: string }>
}

export default async function ManagerStudentsPage({
	searchParams,
}: ManagerStudentsPageProps) {
	const { expelledStudent } = await searchParams
	const today = todayValue()

	const [user, students, groups, payments] = await Promise.all([
		getCurrentUser(),
		getStudents(),
		getGroups(),
		getPayments(),
	])

	return (
		<StudentsOverview
			students={students}
			groups={groups}
			payments={payments}
			today={today}
			studentProfileBasePath='/manager/students'
			expelledStudentName={expelledStudent}
			recordedBy={user?.profileId ?? ''}
		/>
	)
}
