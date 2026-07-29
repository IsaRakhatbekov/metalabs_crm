/** Настройки директора: аудитории. */

import { getClassrooms } from '@/entities/classroom'
import { ClassroomsSettings } from './ClassroomsSettings'
import styles from './page.module.scss'

export default async function DirectorSettingsPage() {
	const classrooms = await getClassrooms()

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Настройки</h1>
			</header>

			<section className={styles.block}>
				<h2 className={styles.sectionTitle}>Аудитории</h2>
				<ClassroomsSettings initialItems={classrooms} />
			</section>
		</section>
	)
}
