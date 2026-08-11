/** Анонимный отзыв студента про ментора/саппорта своей группы. */

import { getGroupById } from '@/entities/group'
import { MentorFeedbackForm } from '@/entities/mentor-feedback'
import { getStudentById } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function StudentFeedbackPage() {
	const user = await getCurrentUser()
	const student = user?.profileId ? await getStudentById(user.profileId) : null

	if (!student) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Студент не найден</p>
			</div>
		)
	}

	const group = await getGroupById(student.groupId)

	if (!group) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Группа не найдена</p>
			</div>
		)
	}

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Отзывы</h1>
				<p className={styles.subtitle}>
					Расскажите менеджеру и директору, если что-то не устраивает в
					занятиях — анонимно, без вашего имени
				</p>
			</header>

			<MentorFeedbackForm mentorName={group.mentor.name} supportName={group.support.name} />
		</div>
	)
}
