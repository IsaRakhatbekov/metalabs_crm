/** Список событий компании — на чтение (СММ и остальные роли). */

import { MARKETING_EVENT_TYPE_LABEL } from '../model/types'
import type { MarketingEventRow } from '../model/buildMarketingEventRows'
import styles from './MarketingEventsList.module.scss'

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

type MarketingEventsListProps = {
	rows: MarketingEventRow[]
}

export function MarketingEventsList({ rows }: MarketingEventsListProps) {
	if (rows.length === 0) {
		return <p className={styles.empty}>Событий пока нет</p>
	}

	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>Дата</th>
						<th scope='col'>Название</th>
						<th scope='col'>Тип</th>
						<th scope='col'>Где</th>
						<th scope='col'>Спикер</th>
						<th scope='col'>Группа</th>
					</tr>
				</thead>
				<tbody>
					{rows.map(row => (
						<tr key={row.id}>
							<td className={styles.date}>
								{formatRuDate(row.date)}
								{row.time ? <span className={styles.time}> · {row.time}</span> : null}
							</td>
							<td>
								<span className={styles.title}>{row.title}</span>
								{row.description ? (
									<span className={styles.description}>{row.description}</span>
								) : null}
							</td>
							<td>
								<span className={styles.badge}>
									{MARKETING_EVENT_TYPE_LABEL[row.type]}
								</span>
							</td>
							<td>{row.location || '—'}</td>
							<td>
								{row.speakerName || '—'}
								{row.speakerExtraPay ? (
									<span className={styles.extraPay}>
										{' '}
										+{row.speakerExtraPay.toLocaleString('ru-RU')} сом
									</span>
								) : null}
							</td>
							<td>{row.groupName || '—'}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
