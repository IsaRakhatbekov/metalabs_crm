/** Финансовый отчёт директора за месяц. */

import Link from 'next/link'
import { getGroups } from '@/entities/group'
import {
	buildMonthFinanceReport,
	listRecentMonths,
	type MonthPaymentKind,
	getPayments,
} from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { ReportEntitySelect } from '../ReportEntitySelect'
import styles from '../page.module.scss'

const KIND_LABEL: Record<MonthPaymentKind, string> = {
	paid: 'Оплатил',
	awaiting: 'Ожидается',
	overdue: 'Должен',
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function formatMonthTitle(month: string): string {
	const [y, m] = month.split('-')
	const date = new Date(Number(y), Number(m) - 1, 1)
	const label = date.toLocaleDateString('ru-RU', {
		month: 'long',
		year: 'numeric',
	})
	return label.charAt(0).toUpperCase() + label.slice(1)
}

type PageProps = {
	searchParams: Promise<{ month?: string }>
}

export default async function DirectorFinanceReportPage({
	searchParams,
}: PageProps) {
	const { month: monthParam } = await searchParams
	const today = todayValue()
	const monthOptions = listRecentMonths(today, 12)
	const allowed = new Set(monthOptions.map(option => option.value))
	const month =
		monthParam && allowed.has(monthParam)
			? monthParam
			: (monthOptions[0]?.value ?? today.slice(0, 7))

	const [payments, students, groups] = await Promise.all([
		getPayments(),
		getStudents(),
		getGroups(),
	])

	const report = buildMonthFinanceReport({
		payments,
		students,
		groups,
		asOf: today,
		month,
	})

	const monthTitle = formatMonthTitle(month)
	const { buckets, rows, incomeSeries } = report

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href='/director/reports'>К отчётам</BackLink>
					<h1 className={styles.title}>Финансы за месяц</h1>
				</div>
			</header>

			<div className={styles.toolbar}>
				<ReportEntitySelect
					label='Месяц'
					paramName='month'
					basePath='/director/reports/finance'
					options={monthOptions}
					value={month}
					placeholder='Месяц'
				/>
			</div>

			<article className={styles.reportDoc}>
				<header className={styles.reportHead}>
					<p className={styles.reportEyebrow}>Финансовый отчёт</p>
					<h1 className={styles.reportTitle}>{monthTitle}</h1>
					<p className={styles.reportMeta}>
						Срез {formatRuDate(today)} · собрано {report.collectionPercent}%
						плана
					</p>
				</header>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Сводка</h2>
						<div className={styles.reportSectionMeta}>
							<span className={[styles.badge, styles.badgeOk].join(' ')}>
								Оплатили {buckets.paid.studentCount}
							</span>
							<span className={[styles.badge, styles.badgeWarn].join(' ')}>
								Ожидается {buckets.awaiting.studentCount}
							</span>
							<span className={[styles.badge, styles.badgeDanger].join(' ')}>
								Долг {buckets.overdue.studentCount}
							</span>
						</div>
					</div>
					<div className={styles.reportTableWrap}>
						<table className={styles.reportTable}>
							<thead>
								<tr>
									<th scope='col'>Показатель</th>
									<th scope='col'>Значение</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td>План месяца</td>
									<td>{formatMoney(report.incomePlan)}</td>
								</tr>
								<tr>
									<td>Собрано</td>
									<td>
										{formatMoney(buckets.paid.amountSum)} ·{' '}
										{report.collectionPercent}%
									</td>
								</tr>
								<tr>
									<td>Оплатили</td>
									<td>
										{buckets.paid.studentCount} ·{' '}
										{formatMoney(buckets.paid.amountSum)}
									</td>
								</tr>
								<tr>
									<td>Ожидается</td>
									<td>
										{buckets.awaiting.studentCount} ·{' '}
										{formatMoney(buckets.awaiting.amountSum)}
									</td>
								</tr>
								<tr>
									<td>Должники</td>
									<td>
										{buckets.overdue.studentCount} ·{' '}
										{formatMoney(buckets.overdue.amountSum)}
									</td>
								</tr>
								<tr>
									<td>К получению (ожид. + долг)</td>
									<td>
										{formatMoney(
											buckets.awaiting.amountSum + buckets.overdue.amountSum,
										)}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</section>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Динамика поступлений</h2>
						<span className={styles.metaLine}>6 мес.</span>
					</div>
					<div className={styles.reportTableWrap}>
						<table className={styles.reportTable}>
							<thead>
								<tr>
									<th scope='col'>Месяц</th>
									<th scope='col'>Сумма</th>
								</tr>
							</thead>
							<tbody>
								{incomeSeries.map(point => (
									<tr key={point.key}>
										<td>{point.label}</td>
										<td>{formatMoney(point.amount)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</section>

				<section className={styles.reportSection}>
					<div className={styles.reportSectionHead}>
						<h2 className={styles.reportSectionTitle}>Студенты</h2>
						<span className={styles.metaLine}>{rows.length}</span>
					</div>
					{rows.length === 0 ? (
						<p className={styles.empty}>Нет записей за месяц</p>
					) : (
						<div className={styles.reportTableWrap}>
							<table className={styles.reportTable}>
								<thead>
									<tr>
										<th scope='col'>№</th>
										<th scope='col'>Студент</th>
										<th scope='col'>Группа</th>
										<th scope='col'>Телефон</th>
										<th scope='col'>Статус</th>
										<th scope='col'>Сумма</th>
										<th scope='col'>Дата</th>
									</tr>
								</thead>
								<tbody>
									{rows.map((row, index) => (
										<tr key={row.paymentId}>
											<td className={styles.tableIndex}>{index + 1}</td>
											<td>
												<Link
													href={`/director/students/${row.studentId}`}
													className={styles.nameLink}
												>
													{row.fullName}
												</Link>
											</td>
											<td>
												{row.groupId ? (
													<Link
														href={`/director/groups/${row.groupId}`}
														className={styles.nameLink}
													>
														{row.groupName}
													</Link>
												) : (
													row.groupName
												)}
											</td>
											<td>{row.phone}</td>
											<td>
												<span
													className={[
														styles.badge,
														row.kind === 'paid'
															? styles.badgeOk
															: row.kind === 'overdue'
																? styles.badgeDanger
																: styles.badgeWarn,
													].join(' ')}
												>
													{KIND_LABEL[row.kind]}
												</span>
											</td>
											<td>{formatMoney(row.amount)}</td>
											<td>{formatRuDate(row.date)}</td>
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
