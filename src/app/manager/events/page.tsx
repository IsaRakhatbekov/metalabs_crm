/** События компании — создаёт менеджер/директор, видят все роли (на чтение). */

import { notFound } from 'next/navigation'
import { getEmployees } from '@/entities/employee'
import { getGroups } from '@/entities/group'
import {
	buildMarketingEventRows,
	getMarketingEvents,
	CreateMarketingEventButton,
	MarketingEventsList,
} from '@/entities/marketing-event'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function ManagerEventsPage() {
	const user = await getCurrentUser()

	if (!user || (user.role !== 'director' && user.role !== 'manager')) {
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
				<div>
					<h1 className={styles.title}>События</h1>
					<p className={styles.hint}>
						Выезды, презентации проектов, уроки со спикером — видно всем ролям,
						чтобы СММ не дёргала менеджеров вопросами «что и когда».
					</p>
				</div>
				<CreateMarketingEventButton
					speakers={mentors.map(mentor => ({ id: mentor.id, fullName: mentor.fullName }))}
					groups={groups.map(group => ({ id: group.id, name: group.name }))}
				/>
			</header>

			<MarketingEventsList rows={rows} />
		</section>
	)
}
