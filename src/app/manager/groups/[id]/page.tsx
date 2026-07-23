/** Страница деталки группы менеджера. */

import { notFound } from 'next/navigation'
import {
	buildEmployeeSelectOptions,
	getEmployees,
	type EmployeeSelectOption,
} from '@/entities/employee'
import {
	buildGroupStudentRows,
	calcGroupStats,
	getGroupById,
} from '@/entities/group'
import { getHomeworksByGroupId } from '@/entities/homework'
import {
	calcGroupCourseProgress,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudents } from '@/entities/student'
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

	const [students, lessons, homeworks, employees] = await Promise.all([
		getStudents(group.id),
		getLessonsByGroupId(group.id),
		getHomeworksByGroupId(group.id),
		getEmployees({ status: 'active' }),
	])

	const courseProgress = calcGroupCourseProgress(
		group.plannedLessonsCount,
		lessons,
	)
	const stats = calcGroupStats(students, lessons, homeworks)
	const studentRows = buildGroupStudentRows(students, lessons, homeworks)

	const mentorOptions = withCurrentMember(
		buildEmployeeSelectOptions(employees, 'mentor'),
		group.mentor,
	)
	const supportOptions = withCurrentMember(
		buildEmployeeSelectOptions(employees, 'support'),
		group.support,
	)

	return (
		<GroupDetailsClient
			group={group}
			students={students}
			courseProgress={courseProgress}
			monthLabel={stats.monthLabel}
			monthPoints={stats.monthLessonSeries}
			studentRows={studentRows}
			mentorOptions={mentorOptions}
			supportOptions={supportOptions}
		/>
	)
}
