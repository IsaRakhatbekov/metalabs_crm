/** Модерация портфолио: карточки своих групп со статусом «на модерации». */

import { getGroups } from '@/entities/group'
import { getPortfolios } from '@/entities/portfolio'
import { getStudents } from '@/entities/student'
import { MentorPortfolioClient } from './MentorPortfolioClient'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный ментор из моков. */
const CURRENT_MENTOR_ID = 'user-m1'

export default async function MentorPortfolioPage() {
	const [myGroups, portfolios, students] = await Promise.all([
		getGroups({ mentorId: CURRENT_MENTOR_ID }),
		getPortfolios({ status: 'pending' }),
		getStudents(),
	])

	const myGroupIds = new Set(myGroups.map(group => group.id))
	const groupById = new Map(myGroups.map(group => [group.id, group.name]))
	const studentById = new Map(students.map(student => [student.id, student]))

	const pending = portfolios
		.filter(item => myGroupIds.has(item.groupId))
		.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

	const items = pending.map(portfolio => ({
		portfolio,
		studentName:
			studentById.get(portfolio.studentId)?.fullName ?? 'Студент',
		courseName: groupById.get(portfolio.groupId) ?? 'Группа',
	}))

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Портфолио</h1>
				<p className={styles.subtitle}>
					Карточки студентов на модерации
				</p>
			</header>

			{items.length === 0 ? (
				<p className={styles.empty}>Нет карточек на модерации</p>
			) : (
				<MentorPortfolioClient items={items} />
			)}
		</div>
	)
}
