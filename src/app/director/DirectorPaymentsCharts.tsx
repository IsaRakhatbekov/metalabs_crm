'use client'

/**
 * Финансовый обзор директора — стиль Soft UI analytics.
 * Данные только из сущностей payment (план / факт / статусы / history).
 */

import { Chart } from '@/shared/ui/Chart'
import type { EChartsOption } from 'echarts'
import type { ReactNode } from 'react'
import styles from './page.module.scss'

export type PaymentListItem = {
	id: string
	studentName: string
	dateLabel: string
	amountLabel: string
	status: 'due' | 'overdue'
	statusLabel: string
}

export type MonthlyIncomePoint = {
	key: string
	label: string
	amount: number
}

type DirectorPaymentsChartsProps = {
	incomePlan: number
	incomeFact: number
	overdueSum: number
	dueSum: number
	overdueCount: number
	dueCount: number
	statusPaidCount: number
	statusDueCount: number
	statusOverdueCount: number
	paidStudentsCount: number
	profilesCount: number
	monthLabel: string
	monthlyIncome: MonthlyIncomePoint[]
	dueItems: PaymentListItem[]
	overdueItems: PaymentListItem[]
}

const COLOR = {
	blue: '#2B69F3',
	green: '#12B76A',
	orange: '#F79009',
	purple: '#7A5AF8',
	red: '#F04438',
	axis: '#98A2B3',
	grid: '#F2F4F7',
} as const

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatCompact(amount: number): string {
	if (amount >= 1_000_000) {
		return `${(amount / 1_000_000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}M`
	}
	if (amount >= 1000) {
		return `${Math.round(amount / 1000)}K`
	}
	return String(amount)
}

function peopleLabel(count: number): string {
	const mod10 = count % 10
	const mod100 = count % 100
	if (mod10 === 1 && mod100 !== 11) return `${count} человек`
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return `${count} человека`
	}
	return `${count} человек`
}

function sparklineOption(values: number[], color: string): EChartsOption {
	return {
		animation: false,
		grid: { left: 0, right: 0, top: 8, bottom: 0 },
		xAxis: {
			type: 'category',
			show: false,
			data: values.map((_, i) => String(i)),
		},
		yAxis: { type: 'value', show: false, min: 'dataMin', max: 'dataMax' },
		series: [
			{
				type: 'line',
				data: values,
				smooth: 0.35,
				symbol: 'none',
				lineStyle: { width: 2.5, color },
				areaStyle: {
					color: {
						type: 'linear',
						x: 0,
						y: 0,
						x2: 0,
						y2: 1,
						colorStops: [
							{ offset: 0, color: `${color}40` },
							{ offset: 1, color: `${color}00` },
						],
					},
				},
			},
		],
	}
}

function MetricIcon({
	tone,
	children,
}: {
	tone: 'blue' | 'green' | 'orange' | 'purple'
	children: ReactNode
}) {
	return (
		<span className={`${styles.metricIcon} ${styles[`metricIcon_${tone}`]}`} aria-hidden>
			{children}
		</span>
	)
}

export function DirectorPaymentsCharts({
	incomePlan,
	incomeFact,
	overdueSum,
	dueSum,
	overdueCount,
	dueCount,
	statusPaidCount,
	statusDueCount,
	statusOverdueCount,
	paidStudentsCount,
	profilesCount,
	monthLabel,
	monthlyIncome,
	dueItems,
	overdueItems,
}: DirectorPaymentsChartsProps) {
	const sparkValues = monthlyIncome.map(point => point.amount)
	const hasSpark = sparkValues.some(v => v > 0)
	const thisMonthPoint = monthlyIncome[monthlyIncome.length - 1]
	const prevMonthPoint = monthlyIncome[monthlyIncome.length - 2]
	const thisMonthAmount = thisMonthPoint?.amount ?? 0
	const prevMonthAmount = prevMonthPoint?.amount ?? 0
	const incomeDeltaPct =
		prevMonthAmount > 0
			? Math.round(((thisMonthAmount - prevMonthAmount) / prevMonthAmount) * 100)
			: null
	const incomeTrendUp = incomeDeltaPct !== null && incomeDeltaPct >= 0

	const collectionPct =
		incomePlan > 0 ? Math.min(100, Math.round((incomeFact / incomePlan) * 100)) : 0
	const overduePctOfPlan =
		incomePlan > 0 ? Math.round((overdueSum / incomePlan) * 100) : 0
	const overdueAlert = overduePctOfPlan > 5

	const areaOption: EChartsOption = {
		color: [COLOR.purple],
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
				lineStyle: { width: 2.5, color: COLOR.purple },
				itemStyle: { color: COLOR.purple },
				areaStyle: {
					color: {
						type: 'linear',
						x: 0,
						y: 0,
						x2: 0,
						y2: 1,
						colorStops: [
							{ offset: 0, color: `${COLOR.purple}33` },
							{ offset: 1, color: `${COLOR.purple}05` },
						],
					},
				},
			},
		],
	}

	const snapshotBars = [
		{ label: 'План', value: incomePlan, color: COLOR.blue },
		{ label: 'Поступило', value: incomeFact, color: COLOR.green },
		{ label: 'К оплате', value: dueSum, color: COLOR.purple },
		{ label: 'Просрочено', value: overdueSum, color: COLOR.orange },
	]

	const barOption: EChartsOption = {
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'shadow' },
			valueFormatter: value => formatMoney(Number(value)),
		},
		grid: { left: 8, right: 12, top: 24, bottom: 8, containLabel: true },
		xAxis: {
			type: 'category',
			data: snapshotBars.map(item => item.label),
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
				type: 'bar',
				name: 'Сумма',
				data: snapshotBars.map(item => ({
					value: item.value,
					itemStyle: {
						color: item.color,
						borderRadius: [6, 6, 0, 0],
					},
				})),
				barWidth: '42%',
			},
		],
	}

	const statusOption: EChartsOption = {
		color: [COLOR.green, COLOR.orange, COLOR.red],
		tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
		series: [
			{
				type: 'pie',
				radius: ['62%', '82%'],
				center: ['50%', '50%'],
				avoidLabelOverlap: true,
				label: { show: false },
				data: [
					{ name: 'Оплачено', value: statusPaidCount },
					{ name: 'К оплате', value: statusDueCount },
					{ name: 'Просрочено', value: statusOverdueCount },
				].filter(item => item.value > 0),
			},
		],
	}

	const debtList = [...overdueItems, ...dueItems].slice(0, 10)

	return (
		<section className={styles.financeSection}>
			<header className={styles.sectionHead}>
				<div>
					<h2 className={styles.sectionTitle}>Финансовый обзор</h2>
					<p className={styles.sectionMeta}>
						{monthLabel}
						{incomePlan > 0 ? ` · собрано ${collectionPct}% плана` : ''}
						{` · оплатили ${paidStudentsCount} из ${profilesCount}`}
					</p>
				</div>
			</header>

			<div className={styles.metricGrid}>
				<article className={styles.metricCard}>
					<div className={styles.metricTop}>
						<MetricIcon tone='blue'>
							<svg width='18' height='18' viewBox='0 0 24 24' fill='none'>
								<path
									d='M4 19V5M4 19h16M8 15v-4M12 15V7M16 15v-6'
									stroke='currentColor'
									strokeWidth='1.8'
									strokeLinecap='round'
								/>
							</svg>
						</MetricIcon>
						<span className={styles.metricLabel}>План / месяц</span>
					</div>
					<p className={`${styles.metricValue} ${styles.metricValueBlue}`}>
						{formatMoney(incomePlan)}
					</p>
					<p className={styles.metricHint}>Сумма всех профилей оплаты</p>
				</article>

				<article className={styles.metricCard}>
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
						<span className={styles.metricLabel}>Поступило</span>
					</div>
					<p className={`${styles.metricValue} ${styles.metricValueGreen}`}>
						{formatMoney(incomeFact)}
					</p>
					{incomeDeltaPct === null ? (
						<p className={styles.metricHint}>
							За месяц · {formatMoney(thisMonthAmount)}
						</p>
					) : (
						<p className={styles.metricCompare}>
							<span className={incomeTrendUp ? styles.deltaUp : styles.deltaDown}>
								{incomeTrendUp ? '↑' : '↓'} {Math.abs(incomeDeltaPct)}%
							</span>
							<span>к прошлому месяцу</span>
						</p>
					)}
					{hasSpark ? (
						<div className={styles.metricSpark}>
							<Chart
								option={sparklineOption(sparkValues, COLOR.green)}
								height={56}
							/>
						</div>
					) : null}
				</article>

				<article className={styles.metricCard}>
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
						<span className={styles.metricLabel}>К оплате</span>
					</div>
					<p className={`${styles.metricValue} ${styles.metricValuePurple}`}>
						{formatMoney(dueSum)}
					</p>
					<p className={styles.metricHint}>
						{peopleLabel(dueCount)} в этом месяце
					</p>
				</article>
			</div>

			<article className={`${styles.metricCard} ${styles.metricCardWide}`}>
				<div className={styles.metricWideLayout}>
					<div className={styles.metricWideMain}>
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
							<span className={styles.metricLabel}>Просрочено</span>
						</div>
						<p className={`${styles.metricValue} ${styles.metricValueOrange}`}>
							{formatMoney(overdueSum)}
							{incomePlan > 0 ? (
								<span className={styles.metricPct}> ({overduePctOfPlan}%)</span>
							) : null}
						</p>
						<p
							className={`${styles.metricHint} ${overdueAlert ? styles.metricAlert : ''}`}
						>
							{peopleLabel(overdueCount)}
							{overdueAlert ? ' · выше 5% плана' : ''}
						</p>
					</div>
				</div>
			</article>

			<div className={styles.financeCharts}>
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

				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<h3 className={styles.panelTitle}>Срез месяца</h3>
						<p className={styles.panelMeta}>План · факт · ожидание · долг</p>
					</header>
					<Chart option={barOption} height={260} />
				</article>
			</div>

			<div className={styles.financeBottom}>
				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<h3 className={styles.panelTitle}>Статусы оплат</h3>
					</header>
					<div className={styles.donutRow}>
						<div className={styles.donutWrap}>
							<Chart option={statusOption} height={180} />
							<div className={styles.donutCenter}>
								<span className={styles.donutValue}>{profilesCount}</span>
								<span className={styles.donutLabel}>профилей</span>
							</div>
						</div>
						<ul className={styles.dotLegend}>
							<li>
								<i style={{ background: COLOR.green }} />
								Оплачено — {statusPaidCount}
							</li>
							<li>
								<i style={{ background: COLOR.orange }} />
								К оплате — {statusDueCount}
							</li>
							<li>
								<i style={{ background: COLOR.red }} />
								Просрочено — {statusOverdueCount}
							</li>
						</ul>
					</div>
				</article>

				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<h3 className={styles.panelTitle}>Долги и ожидание</h3>
						<p className={styles.panelMeta}>
							Просрочено и к оплате · {debtList.length}
						</p>
					</header>
					{debtList.length === 0 ? (
						<p className={styles.empty}>Нет</p>
					) : (
						<ol className={styles.rankList}>
							{debtList.map((item, index) => (
								<li key={item.id}>
									<span className={styles.rankIndex}>{index + 1}</span>
									<span className={styles.rankName}>{item.studentName}</span>
									<span className={styles.rankMeta}>
										{item.dateLabel} · {item.amountLabel}
									</span>
									<span
										className={
											item.status === 'overdue'
												? styles.rankBadgeDanger
												: styles.rankBadgeWarn
										}
									>
										{item.statusLabel}
									</span>
								</li>
							))}
						</ol>
					)}
				</article>
			</div>
		</section>
	)
}
