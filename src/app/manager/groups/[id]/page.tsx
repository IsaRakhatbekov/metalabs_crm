/** Страница деталки группы менеджера. */

import { notFound } from 'next/navigation'
import { getClassrooms } from '@/entities/classroom'
import {
	buildEmployeeSelectOptions,
	getEmployees,
	isRestrictedManagerAccess,
	type EmployeeSelectOption,
} from '@/entities/employee'
import {
	buildGroupStudentRows,
	calcGroupStats,
	getGroupById,
	getGroups,
} from '@/entities/group'
import { getHomeworksByGroupId } from '@/entities/homework'
import {
	calcConductedLessonsCount,
	calcGroupCourseProgress,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getPayments } from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import { GroupDetailsClient } from './GroupDetailsClient'

type ManagerGroupDetailsPageProps = {
	params: Promise<{ id: string }>
}

/** Если текущий назначенный не в active-списке — всё равно показываем в Select. */
function withCurrentMember(
	options: EmployeeSelectOption[],
	member: { id: string; name: string },
): EmployeeSelectOption[] {
	if (!member.id || member.id === 'unassigned') return options
	if (options.some(option => option.value === member.id)) return options
	return [{ value: member.id, label: member.name }, ...options]
}

export default async function ManagerGroupDetailsPage({
	params,
}: ManagerGroupDetailsPageProps) {
	const { id } = await params
	const group = await getGroupById(id)

	if (!group) {
		notFound()
	}

	const [students, lessons, homeworks, employees, classrooms, allGroups, payments, reviewer] =
		await Promise.all([
			getStudents(group.id),
			getLessonsByGroupId(group.id),
			getHomeworksByGroupId(group.id),
			getEmployees({ status: 'active' }),
			getClassrooms(),
			getGroups(),
			getPayments(),
			getCurrentUser(),
		])

	const canArchive =
		reviewer?.role === 'director' ||
		(reviewer?.role === 'manager' && !(await isRestrictedManagerAccess(reviewer)))

	const courseProgress = calcGroupCourseProgress(
		group.plannedLessonsCount,
		lessons,
	)
	const conductedLessonsCount = calcConductedLessonsCount(lessons)
	const stats = calcGroupStats(students, lessons, homeworks)
	const studentIds = new Set(students.map(student => student.id))
	const studentRows = buildGroupStudentRows(students, lessons, homeworks, {
		payments: payments.filter(payment => studentIds.has(payment.studentId)),
		groupPrice: group.price,
	})

	const mentorOptions = withCurrentMember(
		buildEmployeeSelectOptions(employees, 'mentor'),
		group.mentor,
	)
	const supportOptions = withCurrentMember(
		buildEmployeeSelectOptions(employees, 'support'),
		group.support,
	)

	const groupMemberIds = new Set(
		[group.mentor.id, group.support.id].filter(id => id !== 'unassigned'),
	)
	const extraLessonEmployees = employees
		.filter(employee => groupMemberIds.has(employee.id) && employee.salaryType === 'lesson')
		.map(employee => ({ id: employee.id, fullName: employee.fullName }))

	return (
		<GroupDetailsClient
			group={group}
			allGroups={allGroups}
			students={students}
			courseProgress={courseProgress}
			conductedLessonsCount={conductedLessonsCount}
			monthLabel={stats.monthLabel}
			monthPoints={stats.monthLessonSeries}
			studentRows={studentRows}
			mentorOptions={mentorOptions}
			supportOptions={supportOptions}
			classrooms={classrooms}
			canArchive={canArchive}
			extraLessonEmployees={extraLessonEmployees}
		/>
	)
}
