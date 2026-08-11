/** История отправленных отчётов СММ + кнопка «Заполнить новый». */

import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getMarketingReports, MarketingReportsList } from '@/entities/marketing-report'
import { getCurrentUser } from '@/features/auth'
import { Button } from '@/shared/ui/Button'
import styles from './page.module.scss'

export default async function MarketingReportsPage() {
	const user = await getCurrentUser()

	if (!user || user.role !== 'marketing') {
		notFound()
	}

	const allReports = await getMarketingReports()
	const myReports = allReports.filter(report => report.submittedBy === user.id)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div>
					<h1 className={styles.title}>Отчёты</h1>
					<p className={styles.hint}>Ваши отправленные отчёты — видит только директор.</p>
				</div>
				<Link href='/marketing/reports/new'>
					<Button type='button'>Заполнить новый отчёт</Button>
				</Link>
			</header>

			<MarketingReportsList reports={myReports} basePath='/marketing/reports' />
		</section>
	)
}
