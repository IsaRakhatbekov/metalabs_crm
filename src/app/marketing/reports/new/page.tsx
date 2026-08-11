/** Заполнение и отправка нового отчёта СММ. */

import { notFound } from 'next/navigation'
import { MarketingReportForm } from '@/entities/marketing-report'
import { getCurrentUser } from '@/features/auth'
import { BackLink } from '@/shared/ui/BackLink'
import styles from './page.module.scss'

export default async function NewMarketingReportPage() {
	const user = await getCurrentUser()

	if (!user || user.role !== 'marketing') {
		notFound()
	}

	return (
		<section className={styles.page}>
			<BackLink href='/marketing/reports'>К отчётам</BackLink>
			<header className={styles.header}>
				<h1 className={styles.title}>Новый отчёт</h1>
				<p className={styles.hint}>
					Заполните разделы и отправьте — уйдёт напрямую директору.
				</p>
			</header>
			<MarketingReportForm />
		</section>
	)
}
