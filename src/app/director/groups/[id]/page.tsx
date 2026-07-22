/** Деталка группы для директора: сводка, графики и студенты. */

import { notFound } from 'next/navigation'
import {
	buildGroupStudentRows,
	calcGroupStats,
	getGroupById,
	GroupDetailView,
} from '@/entities/group'
import { getHomeworksByGroupId } from '@/entities/homework'
import {
	calcGroupCourseProgress,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudents } from '@/entities/student'

type DirectorGroupDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function DirectorGroupDetailsPage({
	params,
}: DirectorGroupDetailsPageProps) {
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
		<GroupDetailView
			group={group}
			studentsCount={students.length}
			courseProgress={courseProgress}
			backHref='/director/groups'
			studentsBasePath='/director/students'
			monthLabel={stats.monthLabel}
			monthPoints={stats.monthLessonSeries}
			studentRows={studentRows}
		/>
	)
}
