/** Просмотр своего отправленного отчёта + комментарий директора, если есть. */

import { notFound } from 'next/navigation'
import { getMarketingReportById, MarketingReportDetail } from '@/entities/marketing-report'
import { getCurrentUser } from '@/features/auth'
import { BackLink } from '@/shared/ui/BackLink'
import styles from './page.module.scss'

type MarketingReportPageProps = {
	params: Promise<{ id: string }>
}

export default async function MarketingReportPage({ params }: MarketingReportPageProps) {
	const { id } = await params
	const user = await getCurrentUser()

	if (!user || user.role !== 'marketing') {
		notFound()
	}

	const report = await getMarketingReportById(id)
	if (!report || report.submittedBy !== user.id) {
		notFound()
	}

	return (
		<section className={styles.page}>
			<BackLink href='/marketing/reports'>К отчётам</BackLink>
			<MarketingReportDetail report={report} />
		</section>
	)
}
