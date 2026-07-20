/** Страница профиля студента: данные + прогресс курса и посещаемость. */

import { notFound } from 'next/navigation'
import { getGroups } from '@/entities/group'
import {
	calcGroupCourseProgress,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudentById } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { StudentProfile } from './StudentProfile'
import styles from './page.module.scss'

type ManagerStudentDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function ManagerStudentDetailsPage({
	params,
}: ManagerStudentDetailsPageProps) {
	const { id } = await params
	const student = await getStudentById(id)

	if (!student) {
		notFound()
	}

	const [groups, groupLessons] = await Promise.all([
		getGroups(),
		getLessonsByGroupId(student.groupId),
	])

	const group = groups.find(item => item.id === student.groupId)
	const courseProgress = group
		? calcGroupCourseProgress(group.plannedLessonsCount, groupLessons)
		: 0
	const attendancePercent = calcStudentAttendancePercent(
		student.id,
		groupLessons,
	)

	const groupOptions = groups.map(item => ({
		id: item.id,
		name: item.name,
	}))

	return (
		<section className={styles.section}>
			<BackLink href='/manager/students'>К списку студентов</BackLink>
			<StudentProfile
				student={student}
				groups={groupOptions}
				courseProgress={courseProgress}
				attendancePercent={attendancePercent}
			/>
		</section>
	)
}
