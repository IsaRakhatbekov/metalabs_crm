'use client'

/** Один блок отчёта «Причины ухода» — заголовок (Студенты/Сотрудники), фильтр по датам справа, простая таблица разбивки по причинам. */

import { useRouter } from 'next/navigation'
import type { LeaveRecordFull } from '@/entities/leave-record'
import type { LeaveReasonFull } from '@/entities/leave-reason'
import { DateRangeField } from '@/shared/ui/DateRangeField'
import styles from '../page.module.scss'

type ReasonCountRow = {
	reasonLabel: string
	count: number
}

/**
 * Начинаем со всех причин из справочника (даже с 0 использований) — иначе
 * свежесозданная в Настройках причина нигде не появляется, пока её ни разу не
 * применили, и кажется, что справочник и отчёт никак не связаны.
 */
function buildReasonBreakdown(
	reasons: LeaveReasonFull[],
	records: LeaveRecordFull[],
): ReasonCountRow[] {
	const byReason = new Map<string, number>()

	for (const reason of reasons) {
		byReason.set(reason.label, 0)
	}

	for (const record of records) {
		byReason.set(record.reasonLabel, (byReason.get(record.reasonLabel) ?? 0) + 1)
	}

	return [...byReason.entries()]
		.map(([reasonLabel, count]) => ({ reasonLabel, count }))
		.sort((a, b) => b.count - a.count)
}

type LeaveReasonsSectionProps = {
	title: string
	countLabel: string
	reasons: LeaveReasonFull[]
	records: LeaveRecordFull[]
	paramPrefix: 'student' | 'employee'
	fromValue: string
	toValue: string
}

export function LeaveReasonsSection({
	title,
	countLabel,
	reasons,
	records,
	paramPrefix,
	fromValue,
	toValue,
}: LeaveReasonsSectionProps) {
	const router = useRouter()

	const push = (nextFrom: string, nextTo: string) => {
		const url = new URL(window.location.href)
		if (nextFrom) url.searchParams.set(`${paramPrefix}From`, nextFrom)
		else url.searchParams.delete(`${paramPrefix}From`)
		if (nextTo) url.searchParams.set(`${paramPrefix}To`, nextTo)
		else url.searchParams.delete(`${paramPrefix}To`)
		router.push(`${url.pathname}${url.search}`)
	}

	const breakdown = buildReasonBreakdown(reasons, records)

	return (
		<section className={styles.reportSection}>
			<div className={styles.reportSectionHead}>
				<h2 className={styles.reportSectionTitle}>{title}</h2>
				<DateRangeField
					fromValue={fromValue}
					toValue={toValue}
					onChangeFrom={value => push(value, toValue)}
					onChangeTo={value => push(fromValue, value)}
				/>
			</div>

			{breakdown.length === 0 ? (
				<p className={styles.empty}>Записей пока нет</p>
			) : (
				<div className={styles.reportTableWrap}>
					<table className={styles.reportTable} style={{ tableLayout: 'fixed' }}>
						<thead>
							<tr>
								<th scope='col' style={{ width: '50%' }}>
									Причина
								</th>
								<th scope='col' style={{ width: '50%' }}>
									{countLabel}
								</th>
							</tr>
						</thead>
						<tbody>
							{breakdown.map(row => (
								<tr key={row.reasonLabel}>
									<td>{row.reasonLabel}</td>
									<td>{row.count}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</section>
	)
}
