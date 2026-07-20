'use client'

/**
 * Аналитика школы на обзоре директора.
 * Группы / студенты / допуск / портфолио / нагрузка — без выдуманных рядов.
 */

import { Chart } from '@/shared/ui/Chart'
import type { EChartsOption } from 'echarts'
import styles from './page.module.scss'

export type NamedCount = {
	key: string
	label: string
	value: number
}

export type AdmissionFunnelStep = {
	key: string
	label: string
	value: number
	pct: number
}

export type RankRow = {
	id: string
	name: string
	meta: string
	valueLabel: string
}

export type KpiMini = {
	label: string
	value: string
	deltaLabel?: string
	deltaTone?: 'up' | 'down' | 'neutral'
}

type DirectorSchoolChartsProps = {
	groupStatus: NamedCount[]
	studentStatus: NamedCount[]
	admissionFunnel: AdmissionFunnelStep[]
	admissionKpis: KpiMini[]
	portfolioByGroup: NamedCount[]
	employeeLoad: NamedCount[]
	belowThreshold: RankRow[]
	longReview: RankRow[]
	threshold: number
}

const COLOR = {
	blue: '#2B69F3',
	green: '#12B76A',
	orange: '#F79009',
	purple: '#7A5AF8',
	pink: '#EE46BC',
	cyan: '#06AED4',
	red: '#F04438',
	gray: '#98A2B3',
} as const

const DONUT_PALETTE = [
	COLOR.blue,
	COLOR.purple,
	COLOR.cyan,
	COLOR.orange,
	COLOR.pink,
	COLOR.gray,
]

const FUNNEL_COLORS = [
	COLOR.blue,
	COLOR.cyan,
	COLOR.green,
	COLOR.orange,
	COLOR.purple,
	COLOR.red,
]

function HBarList({
	items,
	color,
	zeroColor,
}: {
	items: NamedCount[]
	color: string
	zeroColor?: string
}) {
	const max = Math.max(1, ...items.map(item => item.value))

	return (
		<ul className={styles.hBarList}>
			{items.map(item => (
				<li key={item.key}>
					<span className={styles.hBarLabel}>{item.label}</span>
					<div className={styles.hBarTrack}>
						<span
							className={styles.hBarFill}
							style={{
								width: `${(item.value / max) * 100}%`,
								background:
									item.value === 0 && zeroColor ? zeroColor : color,
							}}
						/>
					</div>
					<strong className={styles.hBarValue}>{item.value}</strong>
				</li>
			))}
		</ul>
	)
}

export function DirectorSchoolCharts({
	groupStatus,
	studentStatus,
	admissionFunnel,
	admissionKpis,
	portfolioByGroup,
	employeeLoad,
	belowThreshold,
	longReview,
	threshold,
}: DirectorSchoolChartsProps) {
	const funnelMax = Math.max(1, ...admissionFunnel.map(step => step.value))
	const studentTotal = studentStatus.reduce((sum, item) => sum + item.value, 0)

	const studentDonutOption: EChartsOption = {
		color: DONUT_PALETTE,
		tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
		series: [
			{
				type: 'pie',
				radius: ['58%', '78%'],
				center: ['50%', '50%'],
				avoidLabelOverlap: true,
				label: { show: false },
				data: studentStatus
					.filter(item => item.value > 0)
					.map(item => ({ name: item.label, value: item.value })),
			},
		],
	}

	return (
		<section className={styles.schoolSection}>
			<header className={styles.sectionHead}>
				<h2 className={styles.sectionTitle}>Школа</h2>
			</header>

			<div className={styles.schoolGrid}>
				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<h3 className={styles.panelTitle}>Группы по статусу</h3>
					</header>
					<HBarList items={groupStatus} color={COLOR.blue} />
				</article>

				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<h3 className={styles.panelTitle}>Студенты</h3>
					</header>
					<div className={styles.donutRow}>
						<div className={styles.donutWrap}>
							<Chart option={studentDonutOption} height={180} />
							<div className={styles.donutCenter}>
								<span className={styles.donutValue}>{studentTotal}</span>
								<span className={styles.donutLabel}>всего</span>
							</div>
						</div>
						<ul className={styles.dotLegend}>
							{studentStatus.map((item, index) => (
								<li key={item.key}>
									<i
										style={{
											background: DONUT_PALETTE[index % DONUT_PALETTE.length],
										}}
									/>
									{item.label} — {item.value}
								</li>
							))}
						</ul>
					</div>
				</article>

				<article className={`${styles.panel} ${styles.panelWide}`}>
					<header className={styles.panelHead}>
						<div>
							<h3 className={styles.panelTitle}>Допуск на стажировку</h3>
							<p className={styles.panelMeta}>Порог {threshold}%</p>
						</div>
					</header>

					<div className={styles.kpiMiniRow}>
						{admissionKpis.map(kpi => (
							<div key={kpi.label} className={styles.kpiMini}>
								<span className={styles.kpiMiniLabel}>{kpi.label}</span>
								<span className={styles.kpiMiniValue}>{kpi.value}</span>
								{kpi.deltaLabel ? (
									<span
										className={
											kpi.deltaTone === 'up'
												? styles.deltaUp
												: kpi.deltaTone === 'down'
													? styles.deltaDown
													: styles.kpiMiniNeutral
										}
									>
										{kpi.deltaLabel}
									</span>
								) : null}
							</div>
						))}
					</div>

					<div className={styles.funnel}>
						{admissionFunnel.map((step, index) => {
							const widthPct =
								step.value === 0
									? 12
									: Math.max(22, (step.value / funnelMax) * 100)
							const color =
								step.value === 0
									? '#D0D5DD'
									: FUNNEL_COLORS[index % FUNNEL_COLORS.length]
							return (
								<div key={step.key} className={styles.funnelRow}>
									<div
										className={styles.funnelBar}
										style={{
											width: `${widthPct}%`,
											background: color,
											color: step.value === 0 ? '#667085' : '#fff',
										}}
									>
										{step.value}
									</div>
									<span className={styles.funnelLabel}>{step.label}</span>
									<strong className={styles.funnelPct}>{step.pct}%</strong>
								</div>
							)
						})}
					</div>
				</article>

				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<div>
							<h3 className={styles.panelTitle}>Портфолио</h3>
							<p className={styles.panelMeta}>Работ по группам</p>
						</div>
					</header>
					<HBarList
						items={portfolioByGroup}
						color={COLOR.blue}
						zeroColor={COLOR.red}
					/>
				</article>

				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<div>
							<h3 className={styles.panelTitle}>Нагрузка</h3>
							<p className={styles.panelMeta}>Групп на сотруднике</p>
						</div>
					</header>
					{employeeLoad.length === 0 ? (
						<p className={styles.empty}>Нет</p>
					) : (
						<HBarList items={employeeLoad} color={COLOR.purple} />
					)}
				</article>

				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<div>
							<h3 className={styles.panelTitle}>Ниже порога</h3>
							<p className={styles.panelMeta}>{belowThreshold.length}</p>
						</div>
					</header>
					{belowThreshold.length === 0 ? (
						<p className={styles.empty}>Все активные проходят порог</p>
					) : (
						<ol className={styles.rankList}>
							{belowThreshold.map((row, index) => (
								<li key={row.id}>
									<span className={styles.rankIndex}>{index + 1}</span>
									<span className={styles.rankName}>{row.name}</span>
									<span className={styles.rankMeta}>{row.meta}</span>
									<span className={styles.rankValue}>{row.valueLabel}</span>
								</li>
							))}
						</ol>
					)}
				</article>

				<article className={styles.panel}>
					<header className={styles.panelHead}>
						<div>
							<h3 className={styles.panelTitle}>ДЗ на проверке</h3>
							<p className={styles.panelMeta}>{longReview.length}</p>
						</div>
					</header>
					{longReview.length === 0 ? (
						<p className={styles.empty}>Нет</p>
					) : (
						<ol className={styles.rankList}>
							{longReview.map((row, index) => (
								<li key={row.id}>
									<span className={styles.rankIndex}>{index + 1}</span>
									<span className={styles.rankName}>{row.name}</span>
									<span className={styles.rankMeta}>{row.meta}</span>
									<span className={styles.rankValue}>{row.valueLabel}</span>
								</li>
							))}
						</ol>
					)}
				</article>
			</div>
		</section>
	)
}
