/** Деталка своей группы для кабинета саппорта. */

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
import { GroupLessonsClient } from './GroupLessonsClient'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

function parseScheduleTime(time: string): { start: string; end: string } {
	const [start = '', end = ''] = time.split('-')
	return { start: start.trim(), end: end.trim() }
}

type SupportGroupDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function SupportGroupDetailsPage({
	params,
}: SupportGroupDetailsPageProps) {
	const { id } = await params
	const group = await getGroupById(id)

	if (!group || group.support.id !== CURRENT_SUPPORT_ID) {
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

	const { start: defaultTimeStart, end: defaultTimeEnd } = parseScheduleTime(
		group.schedule.time,
	)

	const onReviewByLessonId: Record<string, number> = {}
	for (const homework of homeworks) {
		if (!homework.lessonId) continue
		const count = homework.submissions.filter(
			item => item.status === 'on_review',
		).length
		if (count < 1) continue
		onReviewByLessonId[homework.lessonId] =
			(onReviewByLessonId[homework.lessonId] ?? 0) + count
	}

	return (
		<GroupDetailView
			group={group}
			studentsCount={students.length}
			courseProgress={courseProgress}
			backHref='/support/groups'
			studentsBasePath='/support/students'
			monthLabel={stats.monthLabel}
			monthPoints={stats.monthLessonSeries}
			studentRows={studentRows}
			betweenChartsAndStudents={
				<GroupLessonsClient
					groupId={group.id}
					defaultTimeStart={defaultTimeStart}
					defaultTimeEnd={defaultTimeEnd}
					initialLessons={lessons}
					onReviewByLessonId={onReviewByLessonId}
				/>
			}
		/>
	)
}
