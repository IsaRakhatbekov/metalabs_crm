/**
 * Настройки менеджера: причины ухода студентов.
 * Переименование/удаление — только у директора (см. leaveReasonActions.ts),
 * поэтому LeaveReasonsSettings рендерится с canManage={false}.
 */

import { getLeaveReasons, LeaveReasonsSettings } from '@/entities/leave-reason'
import styles from './page.module.scss'

export default async function ManagerSettingsPage() {
	const studentReasons = await getLeaveReasons({ targetType: 'student' })

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Настройки</h1>
			</header>

			<section className={styles.block}>
				<h2 className={styles.sectionTitle}>Причины ухода — студенты</h2>
				<p className={styles.hint}>
					Добавлять причины может менеджер, переименовывать и удалять — только
					директор.
				</p>
				<LeaveReasonsSettings
					targetType='student'
					initialItems={studentReasons}
					canManage={false}
				/>
			</section>
		</section>
	)
}
