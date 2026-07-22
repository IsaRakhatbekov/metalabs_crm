/** Профиль студента своей группы для кабинета саппорта (только просмотр). */

import { notFound } from 'next/navigation'
import { getGroupById } from '@/entities/group'
import {
	calcAdmissionIndicators,
	getHomeworksByGroupId,
} from '@/entities/homework'
import {
	calcGroupCourseProgress,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudentById } from '@/entities/student'
import { StudentProfile } from '@/app/manager/students/[id]/StudentProfile'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '@/app/manager/students/[id]/page.module.scss'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

type SupportStudentDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function SupportStudentDetailsPage({
	params,
}: SupportStudentDetailsPageProps) {
	const { id } = await params
	const student = await getStudentById(id)

	if (!student) {
		notFound()
	}

	const group = await getGroupById(student.groupId)

	if (!group || group.support.id !== CURRENT_SUPPORT_ID) {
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
	const attendancePercent = calcStudentAttendancePercent(
		student.id,
		groupLessons,
	)
	const admission = calcAdmissionIndicators(
		student.id,
		attendancePercent,
		homeworks,
	)

	return (
		<section className={styles.section}>
			<BackLink href='/support/students'>К списку студентов</BackLink>
			<StudentProfile
				student={student}
				groups={[{ id: group.id, name: group.name }]}
				courseProgress={courseProgress}
				attendancePercent={attendancePercent}
				homeworkPercent={admission.homeworkPercent}
				examPercent={admission.examPercent}
				groupBasePath='/support/groups'
				readOnly
			/>
		</section>
	)
}
