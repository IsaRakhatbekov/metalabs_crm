/** Анонимные отзывы студентов про ментора/саппорта — только менеджер/директор. */

import { notFound } from 'next/navigation'
import { getGroups } from '@/entities/group'
import { getEmployees } from '@/entities/employee'
import { buildMentorFeedbackRows, getMentorFeedback, MentorFeedbackList } from '@/entities/mentor-feedback'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function ManagerFeedbackPage() {
	const user = await getCurrentUser()

	if (!user || (user.role !== 'director' && user.role !== 'manager')) {
		notFound()
	}

	const [feedback, groups, employees] = await Promise.all([
		getMentorFeedback(),
		getGroups(),
		getEmployees(),
	])

	const rows = buildMentorFeedbackRows(
		feedback,
		groups.map(group => ({ id: group.id, name: group.name })),
		employees.map(employee => ({ id: employee.id, fullName: employee.fullName })),
	)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Отзывы</h1>
				<p className={styles.hint}>
					Анонимные отзывы студентов про ментора/саппорта — без имён студентов.
				</p>
			</header>

			<MentorFeedbackList rows={rows} />
		</section>
	)
}
