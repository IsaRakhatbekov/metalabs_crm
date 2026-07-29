/** Профиль студента для директора. */

import { notFound } from 'next/navigation'
import { getGroups } from '@/entities/group'
import {
	calcAdmissionIndicators,
	getHomeworksByGroupId,
} from '@/entities/homework'
import {
	calcGroupCourseProgress,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getPaymentByStudentId } from '@/entities/payment'
import { getStudentById } from '@/entities/student'
import { StudentProfile } from '@/app/manager/students/[id]/StudentProfile'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '@/app/manager/students/[id]/page.module.scss'
import { DirectorStudentPayment } from './DirectorStudentPayment'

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

	const [groups, groupLessons, homeworks, payment] = await Promise.all([
		getGroups(),
		getLessonsByGroupId(student.groupId),
		getHomeworksByGroupId(student.groupId),
		getPaymentByStudentId(student.id),
	])

	const group = groups.find(item => item.id === student.groupId)
	const courseProgress = group
		? calcGroupCourseProgress(group.plannedLessonsCount, groupLessons)
		: 0
	const attendancePercent = calcStudentAttendancePercent(
		student.id,
		groupLessons,
	)
	const admission = calcAdmissionIndicators(
		student.id,
		attendancePercent,
		homeworks,
	)

	const groupOptions = groups.map(item => ({
		id: item.id,
		name: item.name,
	}))

	return (
		<section className={styles.section}>
			<BackLink href='/director/students'>К студентам</BackLink>
			<StudentProfile
				student={student}
				groups={groupOptions}
				courseProgress={courseProgress}
				attendancePercent={attendancePercent}
				homeworkPercent={admission.homeworkPercent}
				examPercent={admission.examPercent}
				groupBasePath='/director/groups'
				studentsListPath='/director/students'
				afterHero={
					payment ? (
						<DirectorStudentPayment
							payment={payment}
							groupPrice={group?.price ?? null}
						/>
					) : null
				}
			/>
		</section>
	)
}
