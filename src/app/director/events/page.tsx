/** События компании — директор видит на чтение (создаёт менеджер). */

import { notFound } from 'next/navigation'
import { getEmployees } from '@/entities/employee'
import { getGroups } from '@/entities/group'
import { buildMarketingEventRows, getMarketingEvents, MarketingEventsList } from '@/entities/marketing-event'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function DirectorEventsPage() {
	const user = await getCurrentUser()

	if (!user || user.role !== 'director') {
		notFound()
	}

	const [events, mentors, groups] = await Promise.all([
		getMarketingEvents(),
		getEmployees('mentor'),
		getGroups(),
	])

	const rows = buildMarketingEventRows(
		events,
		mentors.map(mentor => ({ id: mentor.id, fullName: mentor.fullName })),
		groups.map(group => ({ id: group.id, name: group.name })),
	)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>События</h1>
				<p className={styles.hint}>
					Выезды, презентации проектов, уроки со спикером — создаёт менеджер.
				</p>
			</header>

			<MarketingEventsList rows={rows} />
		</section>
	)
}
