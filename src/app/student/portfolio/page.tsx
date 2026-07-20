/** Портфолио студента: свои карточки проектов. */

import { getGroupById } from '@/entities/group'
import { getPortfolios } from '@/entities/portfolio'
import { getStudentById } from '@/entities/student'
import { StudentPortfolioClient } from './StudentPortfolioClient'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный студент из моков. */
const CURRENT_STUDENT_ID = 'user-st1'

export default async function StudentPortfolioPage() {
	const student = await getStudentById(CURRENT_STUDENT_ID)

	if (!student) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Студент не найден</p>
			</div>
		)
	}

	const [portfolios, group] = await Promise.all([
		getPortfolios({ studentId: student.id }),
		getGroupById(student.groupId),
	])

	const sorted = [...portfolios].sort((a, b) =>
		b.updatedAt.localeCompare(a.updatedAt),
	)

	return (
		<div className={styles.page}>
			<StudentPortfolioClient
				studentId={student.id}
				groupId={student.groupId}
				studentName={student.fullName}
				courseName={group?.name}
				portfolios={sorted}
			/>
		</div>
	)
}
