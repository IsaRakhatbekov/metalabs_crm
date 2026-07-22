/** Страница деталки группы менеджера. */

import { notFound } from 'next/navigation'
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

export default async function ManagerGroupDetailsPage({
	params,
}: ManagerGroupDetailsPageProps) {
	const { id } = await params
	const group = await getGroupById(id)

	if (!group) {
		notFound()
	}

	const [students, lessons, homeworks] = await Promise.all([
		getStudents(group.id),
		getLessonsByGroupId(group.id),
		getHomeworksByGroupId(group.id),
	])

	const courseProgress = calcGroupCourseProgress(
		group.plannedLessonsCount,
		lessons,
	)
	const stats = calcGroupStats(students, lessons, homeworks)
	const studentRows = buildGroupStudentRows(students, lessons, homeworks)

	return (
		<GroupDetailsClient
			group={group}
			students={students}
			courseProgress={courseProgress}
			monthLabel={stats.monthLabel}
			monthPoints={stats.monthLessonSeries}
			studentRows={studentRows}
		/>
	)
}
