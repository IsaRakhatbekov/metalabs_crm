/** Отчёты СММ-специалиста — только директор. */

import { notFound } from 'next/navigation'
import { getMarketingReports, MarketingReportsList } from '@/entities/marketing-report'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function DirectorMarketingReportsPage() {
	const user = await getCurrentUser()

	if (!user || user.role !== 'director') {
		notFound()
	}

	const reports = await getMarketingReports()

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Отчёты СММ</h1>
				<p className={styles.hint}>
					Отчёты, которые СММ-специалист заполнил и отправил — с датой отправки.
				</p>
			</header>

			<MarketingReportsList reports={reports} basePath='/director/marketing-reports' />
		</section>
	)
}
