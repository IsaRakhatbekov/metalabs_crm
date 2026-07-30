/**
 * Отчёт директора «Причины ухода» (Шаг 5 плана правок): разбивка по причинам
 * ухода студентов и увольнения сотрудников + хронологический список записей.
 */

import Link from 'next/link'
import { getLeaveRecords, type LeaveRecordFull } from '@/entities/leave-record'
import { BackLink } from '@/shared/ui/BackLink'
import styles from '../page.module.scss'

const TARGET_TYPE_LABEL: Record<LeaveRecordFull['targetType'], string> = {
	student: 'Студент',
	employee: 'Сотрудник',
}

type ReasonBreakdownRow = {
	reasonLabel: string
	students: number
	employees: number
	total: number
}

function formatDateTime(value: string): string {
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

function buildBreakdown(records: LeaveRecordFull[]): ReasonBreakdownRow[] {
	const byReason = new Map<string, ReasonBreakdownRow>()

	for (const record of records) {
		const row = byReason.get(record.reasonLabel) ?? {
			reasonLabel: record.reasonLabel,
			students: 0,
			employees: 0,
			total: 0,
		}

		if (record.targetType === 'student') row.students += 1
		else row.employees += 1
		row.total += 1

		byReason.set(record.reasonLabel, row)
	}

	return [...byReason.values()].sort((a, b) => b.total - a.total)
}

export default async function DirectorLeaveReasonsReportPage() {
	const records = await getLeaveRecords()
	const breakdown = buildBreakdown(records)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href='/director/reports'>К отчётам</BackLink>
					<h1 className={styles.title}>Причины ухода</h1>
				</div>
			</header>

			<article className={styles.reportDoc}>
				<header className={styles.reportHead}>
					<p className={styles.reportEyebrow}>Аналитика</p>
					<h1 className={styles.reportTitle}>
						Студенты и сотрудники по причинам ухода
					</h1>
					<p className={styles.reportMeta}>Всего записей: {records.length}</p>
				</header>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Разбивка по причинам</h2>
					</div>
					{breakdown.length === 0 ? (
						<p className={styles.empty}>Записей пока нет</p>
					) : (
						<div className={styles.reportTableWrap}>
							<table className={styles.reportTable}>
								<thead>
									<tr>
										<th scope='col'>Причина</th>
										<th scope='col'>Студенты</th>
										<th scope='col'>Сотрудники</th>
										<th scope='col'>Всего</th>
									</tr>
								</thead>
								<tbody>
									{breakdown.map(row => (
										<tr key={row.reasonLabel}>
											<td>{row.reasonLabel}</td>
											<td>{row.students}</td>
											<td>{row.employees}</td>
											<td>{row.total}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</section>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Последние записи</h2>
						<span className={styles.metaLine}>{records.length}</span>
					</div>
					{records.length === 0 ? (
						<p className={styles.empty}>Записей пока нет</p>
					) : (
						<div className={styles.reportTableWrap}>
							<table className={styles.reportTable}>
								<thead>
									<tr>
										<th scope='col'>Дата</th>
										<th scope='col'>Тип</th>
										<th scope='col'>Имя</th>
										<th scope='col'>Группа / должность</th>
										<th scope='col'>Причина</th>
										<th scope='col'>Комментарий</th>
									</tr>
								</thead>
								<tbody>
									{records.map(record => (
										<tr key={record.id}>
											<td>{formatDateTime(record.recordedAt)}</td>
											<td>{TARGET_TYPE_LABEL[record.targetType]}</td>
											<td>
												{record.targetType === 'student' ? (
													<Link
														href={`/director/students/${record.targetId}`}
														className={styles.nameLink}
													>
														{record.targetName}
													</Link>
												) : (
													<Link
														href={`/director/employees/${record.targetId}`}
														className={styles.nameLink}
													>
														{record.targetName}
													</Link>
												)}
											</td>
											<td>{record.contextLabel || '—'}</td>
											<td>{record.reasonLabel}</td>
											<td>{record.comment || '—'}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</section>
			</article>
		</section>
	)
}
