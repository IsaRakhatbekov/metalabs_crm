/** Страница профиля студента: данные + прогресс курса и посещаемость. */

import { notFound } from 'next/navigation'
import { getLatestAttentionResolution } from '@/entities/attention-resolution'
import { isRestrictedManagerAccess } from '@/entities/employee'
import { getGroups } from '@/entities/group'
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
import { getLeaveReasons } from '@/entities/leave-reason'
import { getPaymentByStudentId } from '@/entities/payment'
import { getStudentById } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import { BackLink } from '@/shared/ui/BackLink'
import { ManagerStudentPayment } from './ManagerStudentPayment'
import { StudentProfile } from './StudentProfile'
import styles from './page.module.scss'

type ManagerStudentDetailsPageProps = {
	params: Promise<{ id: string }>
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export default async function ManagerStudentDetailsPage({
	params,
}: ManagerStudentDetailsPageProps) {
	const { id } = await params
	const student = await getStudentById(id)

	if (!student) {
		notFound()
	}

	const [groups, groupLessons, homeworks, payment, leaveReasons, reviewer, attentionResolution] =
		await Promise.all([
			getGroups(),
			getLessonsByGroupId(student.groupId),
			getHomeworksByGroupId(student.groupId),
			getPaymentByStudentId(student.id),
			getLeaveReasons({ targetType: 'student' }),
			getCurrentUser(),
			getLatestAttentionResolution(student.id),
		])

	const canDelete =
		reviewer?.role === 'director' ||
		(reviewer?.role === 'manager' && !(await isRestrictedManagerAccess(reviewer)))

	const group = groups.find(item => item.id === student.groupId)
	const courseProgress = group
		? calcGroupCourseProgress(group.plannedLessonsCount, groupLessons)
		: 0
	const courseProgressCounts = {
		conducted: calcConductedLessonsCount(groupLessons),
		planned: group?.plannedLessonsCount ?? 0,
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
	const topicsToReview = buildTopicsToReview(student.id, groupLessons, todayValue())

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
				examPercent={scores.examPercent}
				attendanceCounts={attendanceCounts}
				examCounts={scores.examCounts}
				courseProgressCounts={courseProgressCounts}
				homeworkSubmittedCounts={homeworkSubmittedCounts}
				leaveReasons={leaveReasons}
				canDelete={canDelete}
				consecutiveMissedLessons={consecutiveMissedLessons}
				attentionResolution={attentionResolution}
				topicsToReview={topicsToReview}
			/>
			{payment ? (
				<ManagerStudentPayment
					payment={payment}
					groupPrice={group?.price ?? null}
					studentName={student.fullName}
					today={todayValue()}
					recordedBy={reviewer?.profileId ?? ''}
				/>
			) : null}
		</section>
	)
}
