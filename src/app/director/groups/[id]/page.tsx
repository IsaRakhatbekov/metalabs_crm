/** Деталка группы для директора: сводка, графики и студенты. */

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
import { GroupPriceEditButton } from '@/features/group-price'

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

	return (
		<GroupDetailView
			group={group}
			classroomName={classroomName}
			studentsCount={students.length}
			courseProgress={courseProgress}
			conductedLessonsCount={conductedLessonsCount}
			backHref='/director/groups'
			studentsBasePath='/director/students'
			monthLabel={stats.monthLabel}
			monthPoints={stats.monthLessonSeries}
			studentRows={studentRows}
			priceActions={
				<GroupPriceEditButton
					key={group.price}
					groupId={group.id}
					price={group.price}
				/>
			}
		/>
	)
}
