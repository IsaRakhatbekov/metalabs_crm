'use client'

/**
 * Финансовый обзор директора.
 * KPI + динамика поступлений + таблица студентов из calcMonthPaymentBuckets.
 * Статус оплаты — не поле студента, а корзина месяца (history / nextPlannedDate).
 */

import type { MonthPaymentKind } from '@/entities/payment'
import { Chart } from '@/shared/ui/Chart'
import { DateRangeField } from '@/shared/ui/DateRangeField'
import { SearchField } from '@/shared/ui/SearchField'
import type { EChartsOption } from 'echarts'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import styles from './page.module.scss'

export type MonthlyIncomePoint = {
	key: string
	label: string
	amount: number
}

export type PaymentStudentRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	kind: MonthPaymentKind
	/** YYYY-MM-DD — факт оплаты или срок nextPlannedDate */
	date: string
	/** Только у строк вкладки «Через 3 дня» — сколько дней осталось до срока. */
	daysUntilDue?: number
}

type FilterKey = 'all' | MonthPaymentKind | 'upcoming'

/** null — обе даты диапазона ещё не заданы → фильтр по дате не применяется. */
function resolveCustomRange(
	customFrom: string,
	customTo: string,
): { from: string; to: string } | null {
	if (!customFrom || !customTo) return null
	return { from: customFrom, to: customTo }
}

type DirectorPaymentsChartsProps = {
	monthLabel: string
	paidStudentCount: number
	paidAmountSum: number
	awaitingStudentCount: number
	awaitingAmountSum: number
	overdueStudentCount: number
	overdueAmountSum: number
	incomePlan: number
	monthlyIncome: MonthlyIncomePoint[]
	students: PaymentStudentRow[]
	/** Оплаты со сроком в ближайшие N дней (включая сегодня) — вкладка «Через 3 дня». */
	upcomingRows: PaymentStudentRow[]
}

const COLOR = {
	income: '#2B69F3',
	axis: '#98A2B3',
	grid: '#F2F4F7',
} as const

const KIND_LABEL: Record<MonthPaymentKind, string> = {
	paid: 'Оплатил',
	awaiting: 'Ожидается',
	overdue: 'Должен',
}

const FILTERS: { key: FilterKey; label: string }[] = [
	{ key: 'all', label: 'Все' },
	{ key: 'paid', label: 'Оплатил' },
	{ key: 'awaiting', label: 'Ожидается' },
	{ key: 'overdue', label: 'Должен' },
	{ key: 'upcoming', label: 'Через 3 дня' },
]

function formatDueHint(daysUntilDue: number): string {
	if (daysUntilDue <= 0) return 'Сегодня'
	if (daysUntilDue === 1) return 'Завтра'
	return `Через ${daysUntilDue} дн.`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatCompact(amount: number): string {
	if (amount >= 1_000_000) {
		return `${(amount / 1_000_000).toLocaleString('ru-RU', {
			maximumFractionDigits: 1,
		})}M`
	}
	if (amount >= 1000) {
		return `${Math.round(amount / 1000)}K`
	}
	return String(amount)
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function studentsLabel(count: number): string {
	const mod10 = count % 10
	const mod100 = count % 100
	if (mod10 === 1 && mod100 !== 11) return `${count} студент`
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return `${count} студента`
	}
	return `${count} студентов`
}

function getInitials(fullName: string): string {
	return fullName
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map(part => part[0]?.toUpperCase() ?? '')
		.join('')
}

function MetricIcon({
	tone,
	children,
}: {
	tone: 'green' | 'orange' | 'purple'
	children: ReactNode
}) {
	return (
		<span
			className={`${styles.metricIcon} ${styles[`metricIcon_${tone}`]}`}
			aria-hidden
		>
			{children}
		</span>
	)
}

function statusClass(kind: MonthPaymentKind): string {
	if (kind === 'paid') return styles.payBadgePaid
	if (kind === 'awaiting') return styles.payBadgeAwaiting
	return styles.payBadgeOverdue
}

export function DirectorPaymentsCharts({
	monthLabel,
	paidStudentCount,
	paidAmountSum,
	awaitingStudentCount,
	awaitingAmountSum,
	overdueStudentCount,
	overdueAmountSum,
	incomePlan,
	monthlyIncome,
	students,
	upcomingRows,
}: DirectorPaymentsChartsProps) {
	const [filter, setFilter] = useState<FilterKey>('all')
	const [query, setQuery] = useState('')
	const [isSearchOpen, setIsSearchOpen] = useState(false)
	const [showCustomRange, setShowCustomRange] = useState(false)
	const [customFrom, setCustomFrom] = useState('')
	const [customTo, setCustomTo] = useState('')
	const [debouncedQuery, setDebouncedQuery] = useState('')
	const [showScrollTop, setShowScrollTop] = useState(false)
	const [highlightTable, setHighlightTable] = useState(false)
	const tableRef = useRef<HTMLDivElement>(null)
	const tableSectionRef = useRef<HTMLDivElement>(null)
	const highlightTimerRef = useRef<number | null>(null)

	useEffect(() => {
		const timeoutId = window.setTimeout(() => {
			setDebouncedQuery(query)
		}, 300)

		return () => window.clearTimeout(timeoutId)
	}, [query])

	useEffect(() => {
		return () => {
			if (highlightTimerRef.current !== null) {
				window.clearTimeout(highlightTimerRef.current)
			}
		}
	}, [])

	const selectFilterAndScroll = (next: MonthPaymentKind) => {
		setFilter(next)
		setQuery('')
		setDebouncedQuery('')
		tableRef.current?.scrollTo({ top: 0, behavior: 'auto' })

		if (highlightTimerRef.current !== null) {
			window.clearTimeout(highlightTimerRef.current)
		}
		setHighlightTable(true)
		highlightTimerRef.current = window.setTimeout(() => {
			setHighlightTable(false)
			highlightTimerRef.current = null
		}, 2500)

		window.requestAnimationFrame(() => {
			tableSectionRef.current?.scrollIntoView({
				behavior: 'smooth',
				block: 'start',
			})
		})
	}

	const thisMonthPoint = monthlyIncome[monthlyIncome.length - 1]
	const prevMonthPoint = monthlyIncome[monthlyIncome.length - 2]
	const thisMonthAmount = thisMonthPoint?.amount ?? 0
	const prevMonthAmount = prevMonthPoint?.amount ?? 0

	const collectionPct =
		incomePlan > 0
			? Math.min(100, Math.round((paidAmountSum / incomePlan) * 100))
			: 0

	const normalizedQuery = debouncedQuery.trim().toLowerCase()
	const dateRange = resolveCustomRange(customFrom, customTo)

	const filteredStudents = (filter === 'upcoming' ? upcomingRows : students).filter(
		row => {
			if (filter !== 'all' && filter !== 'upcoming' && row.kind !== filter) {
				return false
			}
			if (dateRange && (row.date < dateRange.from || row.date > dateRange.to)) {
				return false
			}
			if (!normalizedQuery) return true
			return (
				row.fullName.toLowerCase().includes(normalizedQuery) ||
				row.phone.toLowerCase().includes(normalizedQuery)
			)
		},
	)

	useEffect(() => {
		const list = tableRef.current
		if (!list) return

		const onScroll = () => {
			setShowScrollTop(list.scrollTop > 100)
		}

		onScroll()
		list.addEventListener('scroll', onScroll, { passive: true })
		return () => list.removeEventListener('scroll', onScroll)
	}, [filteredStudents.length])

	const areaOption: EChartsOption = {
		color: [COLOR.income],
		tooltip: {
			trigger: 'axis',
			valueFormatter: value => formatMoney(Number(value)),
		},
		grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
		xAxis: {
			type: 'category',
			boundaryGap: false,
			data: monthlyIncome.map(point => point.label),
			axisTick: { show: false },
			axisLine: { show: false },
			axisLabel: { color: COLOR.axis, fontSize: 12, fontWeight: 500 },
		},
		yAxis: {
			type: 'value',
			splitLine: { lineStyle: { color: COLOR.grid } },
			axisLabel: {
				color: COLOR.axis,
				fontSize: 12,
				formatter: (value: number) => formatCompact(value),
			},
		},
		series: [
			{
				type: 'line',
				name: 'Поступило',
				data: monthlyIncome.map(point => point.amount),
				smooth: 0.2,
				symbol: 'circle',
				symbolSize: 6,
				lineStyle: { width: 2.5, color: COLOR.income },
				itemStyle: { color: COLOR.income },
				areaStyle: {
					color: {
						type: 'linear',
						x: 0,
						y: 0,
						x2: 0,
						y2: 1,
						colorStops: [
							{ offset: 0, color: `${COLOR.income}33` },
							{ offset: 1, color: `${COLOR.income}05` },
						],
					},
				},
			},
		],
	}

	return (
		<section className={styles.financeSection}>
			<header className={styles.sectionHead}>
				<div className={styles.sectionHeadTitle}>
					<h2 className={styles.sectionTitle}>Финансовый обзор</h2>
					<p className={styles.sectionMeta}>
						{incomePlan > 0 ? `Собрано ${collectionPct}% плана` : monthLabel}
					</p>
				</div>

				<div className={styles.paySearchWrap}>
					{isSearchOpen ? (
						<div className={styles.paySearchPopover}>
							<SearchField
								value={query}
								onChange={setQuery}
								placeholder='Имя или телефон'
								aria-label='Поиск студентов'
								className={styles.paySearch}
							/>
						</div>
					) : null}
					<button
						type='button'
						className={styles.paySearchToggle}
						aria-label='Поиск студентов'
						aria-expanded={isSearchOpen}
						onClick={() => setIsSearchOpen(current => !current)}
					>
						<svg viewBox='0 0 20 20' fill='none' aria-hidden>
							<circle
								cx='8.5'
								cy='8.5'
								r='5.5'
								stroke='currentColor'
								strokeWidth='1.8'
							/>
							<path
								d='M12.5 12.5 17 17'
								stroke='currentColor'
								strokeWidth='1.8'
								strokeLinecap='round'
							/>
						</svg>
					</button>
				</div>
			</header>

			<div className={styles.metricGrid}>
				<button
					type='button'
					className={[styles.metricCard, styles.metricCardButton].join(' ')}
					onClick={() => selectFilterAndScroll('paid')}
				>
					<div className={styles.metricTop}>
						<MetricIcon tone='green'>
							<svg width='18' height='18' viewBox='0 0 24 24' fill='none'>
								<path
									d='M12 3v12M7 10l5 5 5-5M5 19h14'
									stroke='currentColor'
									strokeWidth='1.8'
									strokeLinecap='round'
									strokeLinejoin='round'
								/>
							</svg>
						</MetricIcon>
						<span className={styles.metricLabel}>Оплатили</span>
					</div>
					<p className={`${styles.metricValue} ${styles.metricValueGreen}`}>
						{formatMoney(paidAmountSum)}
					</p>
					<p className={styles.metricHint}>
						{studentsLabel(paidStudentCount)}
					</p>
				</button>

				<button
					type='button'
					className={[styles.metricCard, styles.metricCardButton].join(' ')}
					onClick={() => selectFilterAndScroll('awaiting')}
				>
					<div className={styles.metricTop}>
						<MetricIcon tone='purple'>
							<svg width='18' height='18' viewBox='0 0 24 24' fill='none'>
								<rect
									x='3'
									y='5'
									width='18'
									height='16'
									rx='2'
									stroke='currentColor'
									strokeWidth='1.8'
								/>
								<path
									d='M3 10h18M8 3v4M16 3v4'
									stroke='currentColor'
									strokeWidth='1.8'
									strokeLinecap='round'
								/>
							</svg>
						</MetricIcon>
						<span className={styles.metricLabel}>Ожидается</span>
					</div>
					<p className={`${styles.metricValue} ${styles.metricValuePurple}`}>
						{formatMoney(awaitingAmountSum)}
					</p>
					<p className={styles.metricHint}>
						{studentsLabel(awaitingStudentCount)} · день оплаты ещё не
						прошёл
					</p>
				</button>

				<button
					type='button'
					className={[styles.metricCard, styles.metricCardButton].join(' ')}
					onClick={() => selectFilterAndScroll('overdue')}
				>
					<div className={styles.metricTop}>
						<MetricIcon tone='orange'>
							<svg width='18' height='18' viewBox='0 0 24 24' fill='none'>
								<circle
									cx='12'
									cy='12'
									r='9'
									stroke='currentColor'
									strokeWidth='1.8'
								/>
								<path
									d='M12 7v6l3 2'
									stroke='currentColor'
									strokeWidth='1.8'
									strokeLinecap='round'
								/>
							</svg>
						</MetricIcon>
						<span className={styles.metricLabel}>Долг</span>
					</div>
					<p className={`${styles.metricValue} ${styles.metricValueOrange}`}>
						{formatMoney(overdueAmountSum)}
					</p>
					<p className={styles.metricHint}>
						{studentsLabel(overdueStudentCount)} · не оплатили за прошлый
						месяц
					</p>
				</button>
			</div>

			<article className={styles.panel}>
				<header className={styles.panelHead}>
					<h3 className={styles.panelTitle}>Поступления по месяцам</h3>
					{prevMonthPoint ? (
						<p className={styles.panelMeta}>
							{thisMonthPoint?.label}: {formatMoney(thisMonthAmount)} ·{' '}
							{prevMonthPoint.label}: {formatMoney(prevMonthAmount)}
						</p>
					) : null}
				</header>
				<Chart option={areaOption} height={260} />
			</article>

			<div ref={tableSectionRef} className={styles.payToolbar}>
				<div
					className={styles.payFilter}
					role='tablist'
					aria-label='Статус оплаты'
				>
					{FILTERS.map(item => {
						const countByKey: Record<FilterKey, number> = {
							all: students.length,
							paid: paidStudentCount,
							awaiting: awaitingStudentCount,
							overdue: overdueStudentCount,
							upcoming: upcomingRows.length,
						}
						const count = countByKey[item.key]

						return (
							<button
								key={item.key}
								type='button'
								role='tab'
								aria-selected={filter === item.key}
								className={[
									styles.payFilterTab,
									filter === item.key ? styles.payFilterTabActive : '',
								]
									.filter(Boolean)
									.join(' ')}
								onClick={() => setFilter(item.key)}
							>
								{item.label} · {count}
							</button>
						)
					})}
					<button
						type='button'
						className={[
							styles.payFilterTab,
							styles.payPeriodToggle,
							showCustomRange ? styles.payFilterTabActive : '',
						]
							.filter(Boolean)
							.join(' ')}
						onClick={() => setShowCustomRange(current => !current)}
					>
						Свой период
					</button>
					{showCustomRange ? (
						<div className={styles.payPeriodRange}>
							<DateRangeField
								fromValue={customFrom}
								toValue={customTo}
								onChangeFrom={setCustomFrom}
								onChangeTo={setCustomTo}
							/>
						</div>
					) : null}
					{customFrom || customTo ? (
						<button
							type='button'
							className={styles.payPeriodReset}
							onClick={() => {
								setCustomFrom('')
								setCustomTo('')
							}}
						>
							Сбросить
						</button>
					) : null}
				</div>
			</div>

			<div className={styles.payTableShell}>
				<div
					ref={tableRef}
					className={[
						styles.payTableWrap,
						highlightTable ? styles.payTableWrapHighlight : '',
					]
						.filter(Boolean)
						.join(' ')}
				>
					{filteredStudents.length === 0 ? (
						<p className={styles.payTableEmpty}>
							<svg
								className={styles.payTableEmptyIcon}
								viewBox='0 0 32 32'
								fill='none'
								aria-hidden
							>
								<path
									fill='currentColor'
									d='M16-0.034C7.159-0.034-0.035,7.158-0.035,16S7.159,32.034,16,32.034S32.035,24.842,32.035,16 S24.841-0.034,16-0.034z M16,30.966C7.748,30.966,1.035,24.252,1.035,16S7.748,1.034,16,1.034S30.965,7.748,30.965,16 S24.252,30.966,16,30.966z'
								/>
								<path
									fill='currentColor'
									d='M16.163,19.823c-2.789,0-5.477,1.179-7.374,3.235c-0.2,0.217-0.187,0.555,0.031,0.755 c0.216,0.2,0.554,0.188,0.755-0.03c1.695-1.838,4.096-2.892,6.587-2.892c2.529,0,4.956,1.081,6.656,2.967 c0.105,0.116,0.251,0.176,0.397,0.176c0.128,0,0.256-0.045,0.358-0.138c0.219-0.197,0.237-0.535,0.039-0.755 C21.709,21.032,18.994,19.823,16.163,19.823z'
								/>
								<path
									fill='currentColor'
									d='M10.5,16.5c1.103,0,2-0.897,2-2s-0.897-2-2-2s-2,0.897-2,2S9.397,16.5,10.5,16.5z M10.5,13.5 c0.551,0,1,0.448,1,1s-0.449,1-1,1s-1-0.448-1-1S9.949,13.5,10.5,13.5z'
								/>
								<path
									fill='currentColor'
									d='M21.5,16.5c1.103,0,2-0.897,2-2s-0.897-2-2-2s-2,0.897-2,2S20.397,16.5,21.5,16.5z M21.5,13.5 c0.551,0,1,0.448,1,1s-0.449,1-1,1s-1-0.448-1-1S20.949,13.5,21.5,13.5z'
								/>
							</svg>
							<span>
								{normalizedQuery ? 'Студент не найден' : 'Нет студентов'}
							</span>
						</p>
					) : (
						<table className={styles.payTable}>
							<thead>
								<tr>
									<th scope='col'>Имя</th>
									<th scope='col'>Телефон</th>
									<th scope='col'>Статус оплаты</th>
									<th scope='col'>Дата оплаты</th>
								</tr>
							</thead>
							<tbody>
								{filteredStudents.map(row => (
									<tr key={row.paymentId} className={styles.payRow}>
										<td>
											<Link
												href={`/director/students/${row.studentId}`}
												className={styles.payNameCell}
											>
												<span className={styles.payAvatar} aria-hidden>
													{getInitials(row.fullName)}
												</span>
												<span className={styles.payName}>{row.fullName}</span>
											</Link>
										</td>
										<td className={styles.payPhone}>
											<Link
												href={`/director/students/${row.studentId}`}
												className={styles.payCellLink}
											>
												{row.phone}
											</Link>
										</td>
										<td>
											<Link
												href={`/director/students/${row.studentId}`}
												className={styles.payCellLink}
											>
												<span
													className={[
														styles.payBadge,
														statusClass(row.kind),
													].join(' ')}
												>
													{KIND_LABEL[row.kind]}
												</span>
											</Link>
										</td>
										<td className={styles.payDate}>
											<Link
												href={`/director/students/${row.studentId}`}
												className={styles.payCellLink}
											>
												{formatRuDate(row.date)}
												{row.daysUntilDue !== undefined ? (
													<span className={styles.payDueHint}>
														{' '}
														· {formatDueHint(row.daysUntilDue)}
													</span>
												) : null}
											</Link>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</div>

				{showScrollTop ? (
					<button
						type='button'
						className={styles.payScrollTop}
						aria-label='Наверх списка'
						onClick={() => {
							tableRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
						}}
					>
						<svg viewBox='0 0 20 20' fill='none' aria-hidden>
							<path
								d='M10 4.5v11M5.5 9 10 4.5 14.5 9'
								stroke='currentColor'
								strokeWidth='2'
								strokeLinecap='round'
								strokeLinejoin='round'
							/>
						</svg>
					</button>
				) : null}
			</div>
		</section>
	)
}
