/** Список анонимных отзывов про ментора/саппорта — только менеджер/директор. */

import { MENTOR_FEEDBACK_CATEGORY_LABEL } from '../model/types'
import type { MentorFeedbackRow } from '../model/buildMentorFeedbackRows'
import styles from './MentorFeedbackList.module.scss'

const TARGET_ROLE_LABEL = {
	mentor: 'Ментор',
	support: 'Саппорт',
} as const

function formatRuDate(value: string): string {
	const date = new Date(value)
	return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

type MentorFeedbackListProps = {
	rows: MentorFeedbackRow[]
}

export function MentorFeedbackList({ rows }: MentorFeedbackListProps) {
	if (rows.length === 0) {
		return <p className={styles.empty}>Отзывов пока нет</p>
	}

	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>Группа</th>
						<th scope='col'>Кого касается</th>
						<th scope='col'>Причина</th>
						<th scope='col'>Комментарий</th>
						<th scope='col'>Дата</th>
					</tr>
				</thead>
				<tbody>
					{rows.map(row => (
						<tr key={row.id}>
							<td>{row.groupName}</td>
							<td>
								<span className={styles.target}>
									{TARGET_ROLE_LABEL[row.targetRole]}
								</span>{' '}
								{row.targetName}
							</td>
							<td>{MENTOR_FEEDBACK_CATEGORY_LABEL[row.category]}</td>
							<td>{row.comment || '—'}</td>
							<td className={styles.date}>{formatRuDate(row.createdAt)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
