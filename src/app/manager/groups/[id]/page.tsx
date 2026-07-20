/** Страница деталки группы. */

import { notFound } from 'next/navigation'
import { getGroupById } from '@/entities/group'
import {
	calcGroupCourseProgress,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudents } from '@/entities/student'
import { GroupDetailsClient } from './GroupDetailsClient'

type ManagerGroupDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function ManagerGroupDetailsPage({
	params,
}: ManagerGroupDetailsPageProps) {
	const { id } = await params
	const group = await getGroupById(id)

	if (!group) {
		notFound()
	}

	const [students, lessons] = await Promise.all([
		getStudents(group.id),
		getLessonsByGroupId(group.id),
	])

	const courseProgress = calcGroupCourseProgress(
		group.plannedLessonsCount,
		lessons,
	)

	return (
		<GroupDetailsClient
			group={group}
			students={students}
			courseProgress={courseProgress}
		/>
	)
}
