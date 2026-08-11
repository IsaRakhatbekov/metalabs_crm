/** Список отправленных отчётов СММ — для директора. */

import Link from 'next/link'
import type { MarketingReportFull } from '../model/types'
import styles from './MarketingReportsList.module.scss'

function formatRuDateTime(value: string): string {
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return value
	return date.toLocaleString('ru-RU', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	})
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

type MarketingReportsListProps = {
	reports: MarketingReportFull[]
	basePath: string
}

export function MarketingReportsList({ reports, basePath }: MarketingReportsListProps) {
	if (reports.length === 0) {
		return <p className={styles.empty}>Отчётов пока нет</p>
	}

	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>Период</th>
						<th scope='col'>Отправлено</th>
						<th scope='col'>Комментарий директора</th>
						<th scope='col'></th>
					</tr>
				</thead>
				<tbody>
					{reports.map(report => (
						<tr key={report.id}>
							<td>
								{formatRuDate(report.periodStart)} — {formatRuDate(report.periodEnd)}
							</td>
							<td>{formatRuDateTime(report.submittedAt)}</td>
							<td>{report.directorComment || '—'}</td>
							<td>
								<Link href={`${basePath}/${report.id}`} className={styles.link}>
									Открыть
								</Link>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
