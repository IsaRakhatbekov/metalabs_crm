/** Обзор кабинета СММ: статистика + полный список событий и задач на одной странице. Отчёты — отдельный раздел. */

import Link from 'next/link'
import { getMarketingEvents, buildMarketingEventRows, MarketingEventsList } from '@/entities/marketing-event'
import { getMarketingReports } from '@/entities/marketing-report'
import { getMarketingTasks, MarketingTasksList } from '@/entities/marketing-task'
import { getEmployees } from '@/entities/employee'
import { getGroups } from '@/entities/group'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function MarketingPage() {
	const user = await getCurrentUser()

	const [events, tasks, reports, mentors, groups] = await Promise.all([
		getMarketingEvents(),
		getMarketingTasks(),
		getMarketingReports(),
		getEmployees('mentor'),
		getGroups(),
	])

	const eventRows = buildMarketingEventRows(
		events,
		mentors.map(mentor => ({ id: mentor.id, fullName: mentor.fullName })),
		groups.map(group => ({ id: group.id, name: group.name })),
	)

	const openTasks = tasks.filter(task => task.status === 'todo')
	const myReportsCount = reports.filter(report => report.submittedBy === user?.id).length

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Обзор</h1>
				<p className={styles.subtitle}>Кабинет СММ-специалиста</p>
			</header>

			<div className={styles.cardsRow}>
				<a href='#tasks' className={styles.statCard}>
					<span className={styles.statValue}>{openTasks.length}</span>
					<span className={styles.statLabel}>открытых задач</span>
				</a>
				<a href='#events' className={styles.statCard}>
					<span className={styles.statValue}>{eventRows.length}</span>
					<span className={styles.statLabel}>событий компании</span>
				</a>
				<Link href='/marketing/reports' className={styles.statCard}>
					<span className={styles.statValue}>{myReportsCount}</span>
					<span className={styles.statLabel}>отправленных отчётов</span>
				</Link>
			</div>

			<section id='events' className={styles.card}>
				<div className={styles.cardHead}>
					<h2 className={styles.cardTitle}>События компании</h2>
					<span className={styles.cardHint}>Создаёт менеджер, здесь — только на чтение</span>
				</div>
				<MarketingEventsList rows={eventRows} />
			</section>

			<section id='tasks' className={styles.card}>
				<div className={styles.cardHead}>
					<h2 className={styles.cardTitle}>Задачи от менеджера</h2>
				</div>
				<MarketingTasksList tasks={tasks} completable />
			</section>
		</div>
	)
}
