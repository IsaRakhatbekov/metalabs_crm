/** Деталка своей группы для кабинета саппорта. */

import { notFound } from 'next/navigation'
import { getClassrooms } from '@/entities/classroom'
import {
	buildGroupStudentRows,
	calcGroupStats,
	getGroupById,
	GroupDetailView,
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
import { GroupLessonsClient } from './GroupLessonsClient'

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
	const user = await getCurrentUser()
	const group = await getGroupById(id)

	if (!group || !user?.profileId || group.support.id !== user.profileId) {
		notFound()
	}

	const [students, lessons, homeworks, classrooms, payments] =
		await Promise.all([
			getStudents(group.id),
			getLessonsByGroupId(group.id),
			getHomeworksByGroupId(group.id),
			getClassrooms(),
			getPayments(),
		])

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
	const classroomName = group.classroomId
		? (classrooms.find(room => room.id === group.classroomId)?.name ?? null)
		: null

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
			classroomName={classroomName}
			studentsCount={students.length}
			courseProgress={courseProgress}
			conductedLessonsCount={conductedLessonsCount}
			backHref='/support/groups'
			studentsBasePath='/support/students'
			showPayments={false}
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
