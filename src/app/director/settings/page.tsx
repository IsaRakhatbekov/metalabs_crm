/** Настройки директора: аудитории, причины ухода (отдельно студенты/сотрудники). */

import { getClassrooms } from '@/entities/classroom'
import { getLeaveReasons, LeaveReasonsSettings } from '@/entities/leave-reason'
import { ClassroomsSettings } from './ClassroomsSettings'
import styles from './page.module.scss'

export default async function DirectorSettingsPage() {
	const [classrooms, studentReasons, employeeReasons] = await Promise.all([
		getClassrooms(),
		getLeaveReasons({ targetType: 'student' }),
		getLeaveReasons({ targetType: 'employee' }),
	])

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Настройки</h1>
			</header>

			<section className={styles.block}>
				<h2 className={styles.sectionTitle}>Аудитории</h2>
				<ClassroomsSettings initialItems={classrooms} />
			</section>

			<section className={styles.block}>
				<h2 className={styles.sectionTitle}>Причины ухода — студенты</h2>
				<LeaveReasonsSettings
					targetType='student'
					initialItems={studentReasons}
				/>
			</section>

			<section className={styles.block}>
				<h2 className={styles.sectionTitle}>Причины ухода — сотрудники</h2>
				<LeaveReasonsSettings
					targetType='employee'
					initialItems={employeeReasons}
				/>
			</section>
		</section>
	)
}
