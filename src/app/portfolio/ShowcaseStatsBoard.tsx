/** Dashboard-статистика школы: 4 KPI + bar + stepped lines. */

import type { ShowcaseStats } from '@/entities/student'
import type {
	ShowcaseBarPoint,
	ShowcaseLinePoint,
} from './buildShowcaseCharts'
import styles from './ShowcaseStatsBoard.module.scss'

type Kpi = {
	label: string
	value: string
	delta: number
	deltaLabel: string
}

type ShowcaseStatsBoardProps = {
	stats: ShowcaseStats
	activeGroups: number
	attendanceBars: ShowcaseBarPoint[]
	modeLines: ShowcaseLinePoint[]
	attendanceTrend: number
	modeTrend: number
}

function formatDelta(value: number): string {
	const sign = value > 0 ? '+' : ''
	return `${sign}${value}%`
}

function BarChart({ points }: { points: ShowcaseBarPoint[] }) {
	const max = Math.max(...points.map(p => p.value), 1)
	const w = 560
	const h = 180
	const padX = 8
	const padBottom = 28
	const padTop = 12
	const chartH = h - padBottom - padTop
	const gap = 14
	const barW = (w - padX * 2 - gap * (points.length - 1)) / points.length

	return (
		<svg
			className={styles.chartSvg}
			viewBox={`0 0 ${w} ${h}`}
			role='img'
			aria-label='Посещаемость по дням'
		>
			{points.map((point, index) => {
				const x = padX + index * (barW + gap)
				const barH = Math.max((point.value / max) * chartH, 2)
				const y = padTop + chartH - barH
				return (
					<g key={`${point.label}-${index}`}>
						<defs>
							<linearGradient
								id={`bar-fill-${index}`}
								x1='0'
								y1='0'
								x2='0'
								y2='1'
							>
								<stop offset='0%' stopColor='#6a6a6a' />
								<stop offset='100%' stopColor='#2a2a2a' />
							</linearGradient>
						</defs>
						<rect
							x={x}
							y={y}
							width={barW}
							height={barH}
							rx={4}
							fill={`url(#bar-fill-${index})`}
						/>
						<rect
							x={x}
							y={y}
							width={barW}
							height={2}
							rx={1}
							fill='#ffffff'
							opacity={0.85}
						/>
						<text
							x={x + barW / 2}
							y={h - 8}
							textAnchor='middle'
							className={styles.axisText}
						>
							{point.label}
						</text>
					</g>
				)
			})}
		</svg>
	)
}

function StepLineChart({ points }: { points: ShowcaseLinePoint[] }) {
	const w = 560
	const h = 180
	const padX = 12
	const padY = 16
	const padBottom = 28
	const chartW = w - padX * 2
	const chartH = h - padY - padBottom
	const max = Math.max(
		...points.flatMap(p => [p.online, p.offline]),
		1,
	)

	const stepX = points.length <= 1 ? 0 : chartW / (points.length - 1)

	const toPath = (values: number[]) => {
		if (values.length === 0) return ''
		const coords = values.map((value, index) => {
			const x = padX + index * stepX
			const y = padY + chartH - (value / max) * chartH
			return { x, y }
		})
		let d = `M ${coords[0]!.x} ${coords[0]!.y}`
		for (let i = 1; i < coords.length; i += 1) {
			const prev = coords[i - 1]!
			const curr = coords[i]!
			d += ` L ${curr.x} ${prev.y} L ${curr.x} ${curr.y}`
		}
		return d
	}

	const onlinePath = toPath(points.map(p => p.online))
	const offlinePath = toPath(points.map(p => p.offline))

	return (
		<svg
			className={styles.chartSvg}
			viewBox={`0 0 ${w} ${h}`}
			role='img'
			aria-label='Формат занятий online и offline'
		>
			<path
				d={offlinePath}
				fill='none'
				stroke='#888888'
				strokeWidth={2}
				strokeLinejoin='round'
				className={styles.lineMuted}
			/>
			<path
				d={onlinePath}
				fill='none'
				stroke='#ffffff'
				strokeWidth={2.25}
				strokeLinejoin='round'
				className={styles.lineGlow}
			/>
			{points.map((point, index) => (
				<text
					key={`${point.label}-${index}`}
					x={padX + index * stepX}
					y={h - 8}
					textAnchor='middle'
					className={styles.axisText}
				>
					{point.label}
				</text>
			))}
		</svg>
	)
}

export function ShowcaseStatsBoard({
	stats,
	activeGroups,
	attendanceBars,
	modeLines,
	attendanceTrend,
	modeTrend,
}: ShowcaseStatsBoardProps) {
	const kpis: Kpi[] = [
		{
			label: 'Сейчас учатся',
			value: stats.activeStudents.toLocaleString('ru-RU'),
			delta: modeTrend,
			deltaLabel: `vs начало периода · ${activeGroups} групп`,
		},
		{
			label: 'Выпускники',
			value: stats.graduates.toLocaleString('ru-RU'),
			delta: attendanceTrend,
			deltaLabel: 'vs начало периода',
		},
		{
			label: 'Посещаемость',
			value: `${stats.attendancePercent}%`,
			delta: attendanceTrend,
			deltaLabel: 'vs начало периода',
		},
		{
			label: 'Работ в витрине',
			value: stats.publishedWorks.toLocaleString('ru-RU'),
			delta: modeTrend,
			deltaLabel: `допуск ${stats.admittedPercent}%`,
		},
	]

	return (
		<section className={styles.section} aria-label='Цифры школы'>
			<div className={styles.container}>
				<ul className={styles.kpiGrid}>
					{kpis.map(kpi => {
						const positive = kpi.delta >= 0
						return (
							<li key={kpi.label} className={styles.kpiCard}>
								<p className={styles.kpiLabel}>{kpi.label}</p>
								<p className={styles.kpiValue}>{kpi.value}</p>
								<p
									className={[
										styles.kpiDelta,
										positive ? styles.kpiUp : styles.kpiDown,
									].join(' ')}
								>
									<span aria-hidden>{positive ? '↑' : '↓'}</span>
									{formatDelta(kpi.delta)} {kpi.deltaLabel}
								</p>
							</li>
						)
					})}
				</ul>

				<div className={styles.chartsGrid}>
					<article className={styles.chartCard}>
						<header className={styles.chartHead}>
							<div>
								<div className={styles.chartTitleRow}>
									<h3 className={styles.chartTitle}>Посещаемость</h3>
									<span
										className={[
											styles.badge,
											attendanceTrend >= 0 ? styles.badgeUp : styles.badgeDown,
										].join(' ')}
									>
										{formatDelta(attendanceTrend)}
									</span>
								</div>
								<p className={styles.chartLead}>
									Средняя явка по дням с уроками
								</p>
							</div>
						</header>
						<div className={styles.chartBody}>
							<BarChart points={attendanceBars} />
						</div>
					</article>

					<article className={styles.chartCard}>
						<header className={styles.chartHead}>
							<div>
								<div className={styles.chartTitleRow}>
									<h3 className={styles.chartTitle}>Формат занятий</h3>
									<span
										className={[
											styles.badge,
											modeTrend >= 0 ? styles.badgeUp : styles.badgeDown,
										].join(' ')}
									>
										{formatDelta(modeTrend)}
									</span>
								</div>
								<p className={styles.chartLead}>
									Присутствия online и offline по дням
								</p>
							</div>
						</header>
						<div className={styles.chartBody}>
							<StepLineChart points={modeLines} />
							<div className={styles.legend}>
								<span className={styles.legendOnline}>Online</span>
								<span className={styles.legendOffline}>Offline</span>
							</div>
						</div>
					</article>
				</div>

				<p className={styles.footNote}>
					Допуск к стажировке: {stats.admittedPercent}% активных студентов
				</p>
			</div>
		</section>
	)
}
