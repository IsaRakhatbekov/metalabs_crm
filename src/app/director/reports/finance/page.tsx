/** Финансовый отчёт директора за месяц. */

import Link from 'next/link'
import {
	calcExpensesForRange,
	getExpenseCategories,
	getExpenses,
} from '@/entities/expense'
import { getEmployees } from '@/entities/employee'
import { getGroups } from '@/entities/group'
import {
	buildMonthFinanceReport,
	calcIncomeForRange,
	listRecentMonths,
	type MonthPaymentKind,
	getPayments,
} from '@/entities/payment'
import { getStudents } from '@/entities/student'
import type { CheckboxItem } from '@/shared/ui/Checkbox'
import { BackLink } from '@/shared/ui/BackLink'
import {
	FinanceFiltersBar,
	type FinanceMethodFilter,
	type FinanceReportType,
	type FinanceSourceFilter,
} from './FinanceFiltersBar'
import styles from '../page.module.scss'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TONE_COUNT = 5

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

type PageProps = {
	searchParams: Promise<{
		month?: string
		from?: string
		to?: string
		type?: string
		method?: string
		groupId?: string
		studentId?: string
		categoryIds?: string
		employeeId?: string
		source?: string
	}>
}

export default async function DirectorFinanceReportPage({
	searchParams,
}: PageProps) {
	const params = await searchParams
	const today = todayValue()
	const monthOptions = listRecentMonths(today, 12)
	const allowed = new Set(monthOptions.map(option => option.value))
	const month =
		params.month && allowed.has(params.month)
			? params.month
			: (monthOptions[0]?.value ?? today.slice(0, 7))

	const from = params.from && DATE_RE.test(params.from) ? params.from : ''
	const to = params.to && DATE_RE.test(params.to) ? params.to : ''
	const hasRange = Boolean(from && to && from <= to)

	const type: FinanceReportType =
		params.type === 'income' || params.type === 'expense'
			? params.type
			: 'both'
	const method: FinanceMethodFilter =
		params.method === 'cash' || params.method === 'online'
			? params.method
			: ''
	const source: FinanceSourceFilter =
		params.source === 'manual' || params.source === 'telegram'
			? params.source
			: ''
	const groupId = params.groupId ?? ''
	const studentId = params.studentId ?? ''
	const employeeId = params.employeeId ?? ''
	const categoryIds = params.categoryIds
		? params.categoryIds.split(',').filter(Boolean)
		: []

	const [payments, students, groups, employees, categories, expenses] =
		await Promise.all([
			getPayments(),
			getStudents(),
			getGroups(),
			getEmployees(),
			getExpenseCategories(),
			hasRange ? getExpenses() : Promise.resolve([]),
		])

	const report = buildMonthFinanceReport({
		payments,
		students,
		groups,
		asOf: today,
		month,
	})

	const { buckets, rows, incomeSeries } = report

	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupsById = new Map(groups.map(group => [group.id, group]))

	const rawIncome = hasRange ? calcIncomeForRange(payments, from, to) : null
	const rawExpenses = hasRange ? calcExpensesForRange(expenses, from, to) : null

	// Доп. фильтры поверх диапазона — считаем по-настоящему, не только показываем UI.
	let incomeRows = rawIncome?.rows ?? []
	if (method) incomeRows = incomeRows.filter(row => row.method === method)
	if (studentId) {
		incomeRows = incomeRows.filter(row => row.studentId === studentId)
	} else if (groupId) {
		incomeRows = incomeRows.filter(
			row => studentsById.get(row.studentId)?.groupId === groupId,
		)
	}
	const incomeTotal = incomeRows.reduce((sum, row) => sum + row.amount, 0)

	let expenseRecords = rawExpenses?.records ?? []
	if (categoryIds.length > 0) {
		const categorySet = new Set(categoryIds)
		expenseRecords = expenseRecords.filter(record =>
			categorySet.has(record.categoryId),
		)
	}
	if (employeeId) {
		expenseRecords = expenseRecords.filter(
			record => record.employeeId === employeeId,
		)
	}
	if (source) {
		expenseRecords = expenseRecords.filter(record => record.source === source)
	}
	const expenseTotal = expenseRecords.reduce(
		(sum, record) => sum + record.amount,
		0,
	)
	const expenseByCategory = (() => {
		const map = new Map<string, { categoryLabel: string; amount: number }>()
		for (const record of expenseRecords) {
			const existing = map.get(record.categoryId)
			if (existing) {
				existing.amount += record.amount
			} else {
				map.set(record.categoryId, {
					categoryLabel: record.categoryLabel,
					amount: record.amount,
				})
			}
		}
		return [...map.entries()]
			.map(([categoryId, value]) => ({ categoryId, ...value }))
			.sort((a, b) => b.amount - a.amount)
	})()

	const showIncome = hasRange && type !== 'expense'
	const showExpense = hasRange && type !== 'income'

	const groupOptions = groups.map(group => ({
		value: group.id,
		label: group.name,
	}))
	const studentOptions = students.map(student => ({
		value: student.id,
		label: student.fullName,
	}))
	const employeeOptions = employees.map(employee => ({
		value: employee.id,
		label: employee.fullName,
	}))
	const categoryItems: CheckboxItem[] = categories.map((category, index) => ({
		id: category.id,
		label: category.name,
		color: `var(--tone-${index % TONE_COUNT}-text)`,
	}))

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href='/director/reports'>К отчётам</BackLink>
					<h1 className={styles.title}>Финансы за месяц</h1>
				</div>
			</header>

			<FinanceFiltersBar
				value={{
					month,
					from,
					to,
					type,
					method,
					groupId,
					studentId,
					categoryIds,
					employeeId,
					source,
				}}
				monthOptions={monthOptions}
				groupOptions={groupOptions}
				studentOptions={studentOptions}
				employeeOptions={employeeOptions}
				categoryItems={categoryItems}
			/>

			<article className={styles.reportDoc}>
				{hasRange ? (
					<section className={styles.reportSection}>
						<div className={styles.reportSectionHead}>
							<h2 className={styles.reportSectionTitle}>
								За период {formatRuDate(from)} — {formatRuDate(to)}
							</h2>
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
									{showIncome ? (
										<tr>
											<td>Доходы (факт. оплаты)</td>
											<td>
												{formatMoney(incomeTotal)} · {incomeRows.length}{' '}
												платежей
											</td>
										</tr>
									) : null}
									{showExpense ? (
										<tr>
											<td>Расходы</td>
											<td>
												{formatMoney(expenseTotal)} · {expenseRecords.length}{' '}
												записей
											</td>
										</tr>
									) : null}
									{showIncome && showExpense ? (
										<tr>
											<td>Итог (доходы − расходы)</td>
											<td>{formatMoney(incomeTotal - expenseTotal)}</td>
										</tr>
									) : null}
								</tbody>
							</table>
						</div>

						{showExpense && expenseByCategory.length > 0 ? (
							<div className={styles.reportTableWrap}>
								<table className={styles.reportTable}>
									<thead>
										<tr>
											<th scope='col'>Категория расхода</th>
											<th scope='col'>Сумма</th>
										</tr>
									</thead>
									<tbody>
										{expenseByCategory.map(category => (
											<tr key={category.categoryId}>
												<td>{category.categoryLabel}</td>
												<td>{formatMoney(category.amount)}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						) : null}

						{showIncome && incomeRows.length > 0 ? (
							<div className={styles.reportTableWrap}>
								<table className={styles.reportTable}>
									<thead>
										<tr>
											<th scope='col'>№</th>
											<th scope='col'>Студент</th>
											<th scope='col'>Группа</th>
											<th scope='col'>Способ</th>
											<th scope='col'>Сумма</th>
											<th scope='col'>Дата</th>
										</tr>
									</thead>
									<tbody>
										{incomeRows.map((row, index) => {
											const student = studentsById.get(row.studentId)
											const group = student
												? groupsById.get(student.groupId)
												: undefined
											return (
												<tr key={row.recordId}>
													<td className={styles.tableIndex}>{index + 1}</td>
													<td>
														{student ? (
															<Link
																href={`/director/students/${student.id}`}
																className={styles.nameLink}
															>
																{student.fullName}
															</Link>
														) : (
															row.studentId
														)}
													</td>
													<td>{group?.name ?? '—'}</td>
													<td>
														{row.method === 'cash' ? 'Наличные' : 'Онлайн'}
													</td>
													<td>{formatMoney(row.amount)}</td>
													<td>{formatRuDate(row.paidAt)}</td>
												</tr>
											)
										})}
									</tbody>
								</table>
							</div>
						) : null}

						{showExpense && expenseRecords.length > 0 ? (
							<div className={styles.reportTableWrap}>
								<table className={styles.reportTable}>
									<thead>
										<tr>
											<th scope='col'>№</th>
											<th scope='col'>Категория</th>
											<th scope='col'>Сотрудник</th>
											<th scope='col'>Сумма</th>
											<th scope='col'>Дата</th>
										</tr>
									</thead>
									<tbody>
										{expenseRecords.map((record, index) => (
											<tr key={record.id}>
												<td className={styles.tableIndex}>{index + 1}</td>
												<td>{record.categoryLabel}</td>
												<td>{record.employeeName ?? '—'}</td>
												<td>{formatMoney(record.amount)}</td>
												<td>{formatRuDate(record.date)}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						) : null}
					</section>
				) : null}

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
