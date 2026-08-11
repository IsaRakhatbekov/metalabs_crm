/** Рейтинг группы студента: место = среднее посещаемости и ДЗ, для соревнования между студентами. */

import { buildGroupRating, buildGroupStudentRows, GroupRatingTable } from '@/entities/group'
import { getHomeworksByGroupId } from '@/entities/homework'
import { getLessonsByGroupId } from '@/entities/lesson'
import { getStudentById, getStudents } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function StudentRatingPage() {
	const user = await getCurrentUser()
	const student = user?.profileId ? await getStudentById(user.profileId) : null

	if (!student) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Студент не найден</p>
			</div>
		)
	}

	const [groupStudents, lessons, homeworks] = await Promise.all([
		getStudents({ groupId: student.groupId }),
		getLessonsByGroupId(student.groupId),
		getHomeworksByGroupId(student.groupId),
	])

	const rows = buildGroupStudentRows(groupStudents, lessons, homeworks)
	const rating = buildGroupRating(rows)

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Рейтинг группы</h1>
				<p className={styles.subtitle}>
					Балл = среднее посещаемости и оценок за домашние задания
				</p>
			</header>

			<GroupRatingTable rows={rating} highlightStudentId={student.id} />
		</div>
	)
}
