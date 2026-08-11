/** Профиль студента своей группы для кабинета ментора (только просмотр). */

import { notFound } from 'next/navigation'
import { getLatestAttentionResolution } from '@/entities/attention-resolution'
import { getGroupById } from '@/entities/group'
import {
	calcMissedHomework,
	calcStudentScores,
	calcSubmittedHomework,
	getHomeworksByGroupId,
} from '@/entities/homework'
import {
	buildTopicsToReview,
	calcConductedLessonsCount,
	calcConsecutiveMissedLessons,
	calcGroupCourseProgress,
	calcStudentAttendanceCounts,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudentById } from '@/entities/student'
import { StudentProfile } from '@/app/manager/students/[id]/StudentProfile'
import { getCurrentUser } from '@/features/auth'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '@/app/manager/students/[id]/page.module.scss'

type MentorStudentDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function MentorStudentDetailsPage({
	params,
}: MentorStudentDetailsPageProps) {
	const { id } = await params
	const user = await getCurrentUser()
	const student = await getStudentById(id)

	if (!student) {
		notFound()
	}

	const group = await getGroupById(student.groupId)

	if (!group || !user?.profileId || group.mentor.id !== user.profileId) {
		notFound()
	}

	const [groupLessons, homeworks, attentionResolution] = await Promise.all([
		getLessonsByGroupId(student.groupId),
		getHomeworksByGroupId(student.groupId),
		getLatestAttentionResolution(student.id),
	])
	const courseProgress = calcGroupCourseProgress(
		group.plannedLessonsCount,
		groupLessons,
	)
	const courseProgressCounts = {
		conducted: calcConductedLessonsCount(groupLessons),
		planned: group.plannedLessonsCount,
	}
	const attendancePercent = calcStudentAttendancePercent(
		student.id,
		groupLessons,
	)
	const attendanceCounts = calcStudentAttendanceCounts(student.id, groupLessons)
	const scores = calcStudentScores(
		student.id,
		attendancePercent,
		homeworks,
	)
	const homeworkSubmittedCounts = {
		submitted: calcSubmittedHomework(student.id, homeworks),
		total: calcMissedHomework(student.id, homeworks).total,
	}
	const consecutiveMissedLessons = calcConsecutiveMissedLessons(
		student.id,
		groupLessons,
	)
	const topicsToReview = buildTopicsToReview(student.id, groupLessons)

	return (
		<section className={styles.section}>
			<BackLink href='/mentor/students'>К списку студентов</BackLink>
			<StudentProfile
				student={student}
				groups={[{ id: group.id, name: group.name }]}
				courseProgress={courseProgress}
				attendancePercent={attendancePercent}
				examPercent={scores.examPercent}
				attendanceCounts={attendanceCounts}
				examCounts={scores.examCounts}
				courseProgressCounts={courseProgressCounts}
				homeworkSubmittedCounts={homeworkSubmittedCounts}
				groupBasePath='/mentor/groups'
				readOnly
				consecutiveMissedLessons={consecutiveMissedLessons}
				attentionResolution={attentionResolution}
				topicsToReview={topicsToReview}
				lessonBasePath={`/mentor/groups/${group.id}/lessons`}
			/>
		</section>
	)
}
