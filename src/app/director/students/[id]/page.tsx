/** Профиль студента для директора. */

import { notFound } from 'next/navigation'
import { getGroups } from '@/entities/group'
import {
	calcGroupCourseProgress,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudentById } from '@/entities/student'
import { StudentProfile } from '@/app/manager/students/[id]/StudentProfile'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '@/app/manager/students/[id]/page.module.scss'

type DirectorStudentDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function DirectorStudentDetailsPage({
	params,
}: DirectorStudentDetailsPageProps) {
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
			<BackLink href='/director'>К обзору</BackLink>
			<StudentProfile
				student={student}
				groups={groupOptions}
				courseProgress={courseProgress}
				attendancePercent={attendancePercent}
				groupBasePath={null}
				studentsListPath='/director'
			/>
		</section>
	)
}
