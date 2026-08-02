/** Раздел студентов менеджера: сводка, должники. */

import { getGroups } from '@/entities/group'
import { getPayments } from '@/entities/payment'
import { getStudents, StudentsOverview } from '@/entities/student'

/** Пока нет auth — фиксируем от имени менеджера-мока. */
const MANAGER_RECORDED_BY = 'user-mgr1'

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

	const [students, groups, payments] = await Promise.all([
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
			recordedBy={MANAGER_RECORDED_BY}
		/>
	)
}
