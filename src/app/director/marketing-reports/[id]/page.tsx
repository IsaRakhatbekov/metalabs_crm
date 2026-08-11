/** Полный отчёт СММ + необязательный комментарий директора. */

import { notFound } from 'next/navigation'
import { getMarketingReportById, MarketingReportDetail } from '@/entities/marketing-report'
import { getCurrentUser } from '@/features/auth'
import { BackLink } from '@/shared/ui/BackLink'
import styles from './page.module.scss'

type DirectorMarketingReportPageProps = {
	params: Promise<{ id: string }>
}

export default async function DirectorMarketingReportPage({
	params,
}: DirectorMarketingReportPageProps) {
	const { id } = await params
	const user = await getCurrentUser()

	if (!user || user.role !== 'director') {
		notFound()
	}

	const report = await getMarketingReportById(id)
	if (!report) {
		notFound()
	}

	return (
		<section className={styles.page}>
			<BackLink href='/director/marketing-reports'>К отчётам СММ</BackLink>
			<MarketingReportDetail report={report} editableComment />
		</section>
	)
}
