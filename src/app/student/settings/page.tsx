/** Настройки: студент редактирует свои личные данные. */

import { getStudentById } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import { StudentSettingsForm } from './StudentSettingsForm'
import styles from './page.module.scss'

export default async function StudentSettingsPage() {
	const user = await getCurrentUser()
	const student = user?.profileId ? await getStudentById(user.profileId) : null

	if (!student) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Студент не найден</p>
			</div>
		)
	}

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Настройки</h1>
				<p className={styles.subtitle}>Ваши личные данные</p>
			</header>

			<StudentSettingsForm student={student} />
		</div>
	)
}
