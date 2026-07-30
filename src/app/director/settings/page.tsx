/** Настройки директора: аудитории, причины ухода. */

import { getClassrooms } from '@/entities/classroom'
import { getLeaveReasons } from '@/entities/leave-reason'
import { ClassroomsSettings } from './ClassroomsSettings'
import { LeaveReasonsSettings } from './LeaveReasonsSettings'
import styles from './page.module.scss'

export default async function DirectorSettingsPage() {
	const [classrooms, leaveReasons] = await Promise.all([
		getClassrooms(),
		getLeaveReasons(),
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
				<h2 className={styles.sectionTitle}>Причины ухода</h2>
				<LeaveReasonsSettings initialItems={leaveReasons} />
			</section>
		</section>
	)
}
