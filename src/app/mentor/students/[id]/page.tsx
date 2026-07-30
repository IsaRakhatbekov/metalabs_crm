/** Профиль студента своей группы для кабинета ментора (только просмотр). */

import { notFound } from 'next/navigation'
import { getGroupById } from '@/entities/group'
import {
	calcMissedHomework,
	calcStudentScores,
	calcSubmittedHomework,
	getHomeworksByGroupId,
} from '@/entities/homework'
import {
	calcConductedLessonsCount,
	calcGroupCourseProgress,
	calcStudentAttendanceCounts,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudentById } from '@/entities/student'
import { StudentProfile } from '@/app/manager/students/[id]/StudentProfile'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '@/app/manager/students/[id]/page.module.scss'

/** Пока нет авторизации — фиксированный ментор из моков. */
const CURRENT_MENTOR_ID = 'user-m1'

type MentorStudentDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function MentorStudentDetailsPage({
	params,
}: MentorStudentDetailsPageProps) {
	const { id } = await params
	const student = await getStudentById(id)

	if (!student) {
		notFound()
	}

	const group = await getGroupById(student.groupId)

	if (!group || group.mentor.id !== CURRENT_MENTOR_ID) {
		notFound()
	}

	const [groupLessons, homeworks] = await Promise.all([
		getLessonsByGroupId(student.groupId),
		getHomeworksByGroupId(student.groupId),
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
			/>
		</section>
	)
}
