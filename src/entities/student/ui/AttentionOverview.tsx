'use client'

/**
 * «Нужно внимание»: кнопки-фильтры по уровню риска (критично/внимание/норм) —
 * переключают таблицу студентов этого уровня снизу.
 */

import Link from 'next/link'
import { useState } from 'react'
import { buildWhatsAppHref } from '@/shared/lib/buildWhatsAppHref'
import { pluralizeRu } from '@/shared/lib/pluralizeRu'
import { WhatsAppIcon } from '@/shared/ui/icons'
import type { AttentionItem, AttentionSeverity } from '../model/buildAttentionOverview'
import { ResolveAttentionButton } from './ResolveAttentionButton'
import styles from './AttentionOverview.module.scss'

type AttentionOverviewProps = {
	items: AttentionItem[]
	studentBasePath: string
	/** Телефон студента по id — если есть, в таблице появится кнопка WhatsApp. */
	phoneByStudentId?: Record<string, string>
}

function buildAttentionWhatsAppHref(phone: string, item: AttentionItem): string {
	const lessonsWord = pluralizeRu(item.missedLessons, 'урок', 'урока', 'уроков')
	const message = `Здравствуйте, ${item.studentName}!\nВы пропустили ${item.missedLessons} ${lessonsWord} в группе «${item.groupName}». Всё ли хорошо?\nЕсли есть трудности напишите нам, поможем разобраться!`
	return buildWhatsAppHref(phone, message)
}

const SEVERITY_LABEL: Record<AttentionSeverity, string> = {
	critical: 'Критично',
	warning: 'Внимание',
	ok: 'Нормально',
}

const SEVERITY_BADGE_CLASS: Record<AttentionSeverity, string> = {
	critical: styles.badgeCritical,
	warning: styles.badgeWarning,
	ok: styles.badgeOk,
}

const SEVERITY_FILTER_CLASS: Record<AttentionSeverity, string> = {
	critical: styles.filterCritical,
	warning: styles.filterWarning,
	ok: styles.filterOk,
}

const SEVERITIES: AttentionSeverity[] = ['critical', 'warning', 'ok']

export function AttentionOverview({
	items,
	studentBasePath,
	phoneByStudentId,
}: AttentionOverviewProps) {
	const [selected, setSelected] = useState<AttentionSeverity>('critical')

	const counts: Record<AttentionSeverity, number> = {
		critical: items.filter(item => item.severity === 'critical').length,
		warning: items.filter(item => item.severity === 'warning').length,
		ok: items.filter(item => item.severity === 'ok').length,
	}

	const rows = items.filter(item => item.severity === selected)

	return (
		<div className={styles.root}>
			<div className={styles.filterRow} role='group' aria-label='Уровень риска'>
				{SEVERITIES.map(severity => (
					<button
						key={severity}
						type='button'
						onClick={() => setSelected(severity)}
						aria-pressed={selected === severity}
						className={[
							styles.filterButton,
							SEVERITY_FILTER_CLASS[severity],
							selected === severity ? styles.filterButtonActive : '',
						].join(' ')}
					>
						{SEVERITY_LABEL[severity]}
						<span className={styles.filterCount}>{counts[severity]}</span>
					</button>
				))}
			</div>

			<div className={styles.head}>
				<p className={styles.title}>{SEVERITY_LABEL[selected]}</p>
				<p className={styles.hint}>{rows.length} студентов</p>
			</div>

			{rows.length === 0 ? (
				<p className={styles.empty}>Никого нет в этой категории</p>
			) : (
				<div className={styles.tableFrame}>
					<table className={styles.table}>
						<thead>
							<tr>
								<th scope='col'>№</th>
								<th scope='col'>Студент</th>
								<th scope='col'>Группа</th>
								<th scope='col'>Посещаемость</th>
								<th scope='col'>Не сдано ДЗ</th>
								<th scope='col'>Уровень</th>
								<th scope='col'></th>
								{phoneByStudentId ? <th scope='col'></th> : null}
							</tr>
						</thead>
						<tbody>
							{rows.map((item, index) => {
								const phone = phoneByStudentId?.[item.studentId]
								return (
									<tr key={item.studentId}>
										<td className={styles.tableIndex}>{index + 1}</td>
										<td>
											<Link
												href={`${studentBasePath}/${item.studentId}`}
												className={styles.nameLink}
											>
												{item.studentName}
											</Link>
										</td>
										<td>{item.groupName}</td>
										<td>
											{item.attendanceCounts.total === 0
												? '—'
												: `${item.attendanceCounts.present}/${item.attendanceCounts.total}`}
										</td>
										<td>{item.missedHomework}</td>
										<td>
											<span
												className={[
													styles.badge,
													SEVERITY_BADGE_CLASS[item.severity],
												].join(' ')}
											>
												{SEVERITY_LABEL[item.severity]}
											</span>
										</td>
										<td>
											{item.severity !== 'ok' ? (
												<ResolveAttentionButton studentId={item.studentId} />
											) : null}
										</td>
										{phoneByStudentId ? (
											<td>
												{phone ? (
													<a
														href={buildAttentionWhatsAppHref(phone, item)}
														target='_blank'
														rel='noopener noreferrer'
														className={styles.whatsappButton}
														title='Написать в WhatsApp'
													>
														<WhatsAppIcon size={18} />
													</a>
												) : null}
											</td>
										) : null}
									</tr>
								)
							})}
						</tbody>
					</table>
				</div>
			)}
		</div>
	)
}
