import Link from 'next/link'
import type { ReactNode } from 'react'
import type { CalendarDay, CalendarModel, CalendarViewMode } from '../model/types'
import {
	formatTodayLabel,
	getCalendarMonthLabel,
	getCalendarMonthShortLabel,
	getCalendarWeekLabel,
	getCalendarWeekdayLabels,
	getMonthGrid,
	getWeekGrid,
	shiftMonth,
	shiftWeek,
	shiftYear,
	toTodayValue,
} from '../model/getMonthGrid'
import { buildGroupToneMap, buildLegendItems } from './groupTones'
import { CalendarAdvanceBadge } from './CalendarAdvanceBadge'
import { CalendarPaymentBadge } from './CalendarPaymentBadge'
import styles from './CalendarMonth.module.scss'

const EVENT_TONES = [
	styles.eventTone0,
	styles.eventTone1,
	styles.eventTone2,
	styles.eventTone3,
	styles.eventTone4,
] as const

const SWATCH_TONES = [
	styles.swatchTone0,
	styles.swatchTone1,
	styles.swatchTone2,
	styles.swatchTone3,
	styles.swatchTone4,
] as const

type CalendarMonthProps = {
	mode: CalendarViewMode
	year: number
	month: number
	/** Якорная дата недели YYYY-MM-DD */
	weekDate: string
	calendar: CalendarModel
	basePath: string
	/** Показывать уроки и старты групп. По умолчанию true. */
	showLessons?: boolean
	/** Показывать плановые оплаты. По умолчанию true. */
	showPayments?: boolean
	/** Показывать авансы сотрудников. По умолчанию false. */
	showAdvances?: boolean
	/** Показывать легенду цветов групп сверху. По умолчанию true. */
	showLegend?: boolean
	/** Доп. query (например layers), сохраняются при навигации. */
	queryExtras?: Record<string, string>
	/** Базовый путь профиля студента — для ссылки в карточке оплаты. */
	studentProfileBasePath?: string
	/** Базовый путь карточки сотрудника — для ссылки в карточке аванса. */
	employeeProfileBasePath?: string
	/** Слот справа в тулбаре (после стрелок навигации). */
	toolbarEnd?: ReactNode
}

type DayItem = {
	key: string
	node: ReactNode
}

type QueryState = {
	view: CalendarViewMode
	year: number
	month: number
	date: string
}

function ClockIcon() {
	return (
		<svg width='11' height='11' viewBox='0 0 16 16' fill='none' aria-hidden>
			<circle cx='8' cy='8' r='6.25' stroke='currentColor' strokeWidth='1.4' />
			<path
				d='M8 4.5V8l2.25 1.5'
				stroke='currentColor'
				strokeWidth='1.4'
				strokeLinecap='round'
				strokeLinejoin='round'
			/>
		</svg>
	)
}

function RoomIcon() {
	return (
		<svg width='11' height='11' viewBox='0 0 16 16' fill='none' aria-hidden>
			<path
				d='M2.5 13.5V5.8L8 2.5l5.5 3.3v7.7'
				stroke='currentColor'
				strokeWidth='1.4'
				strokeLinecap='round'
				strokeLinejoin='round'
			/>
			<path
				d='M6.2 13.5V9.2h3.6v4.3'
				stroke='currentColor'
				strokeWidth='1.4'
				strokeLinecap='round'
				strokeLinejoin='round'
			/>
		</svg>
	)
}

function buildHref(
	basePath: string,
	state: QueryState,
	queryExtras?: Record<string, string>,
): string {
	const params = new URLSearchParams({
		view: state.view,
		year: String(state.year),
		month: String(state.month),
		date: state.date,
	})

	if (queryExtras) {
		for (const [key, value] of Object.entries(queryExtras)) {
			if (value) params.set(key, value)
		}
	}

	return `${basePath}?${params.toString()}`
}

function collectGroups(calendar: CalendarModel) {
	const groups: Array<{ groupId: string; groupName: string }> = []

	for (const day of calendar.days) {
		for (const lesson of day.lessons) {
			groups.push({
				groupId: lesson.groupId,
				groupName: lesson.groupName,
			})
		}
		for (const start of day.groupStarts) {
			groups.push({
				groupId: start.groupId,
				groupName: start.groupName,
			})
		}
	}

	return groups
}

function sortLessons<T extends { timeStart: string; groupName: string }>(
	lessons: T[],
): T[] {
	return [...lessons].sort((a, b) => {
		const byTime = a.timeStart.localeCompare(b.timeStart)
		if (byTime !== 0) return byTime
		return a.groupName.localeCompare(b.groupName, 'ru')
	})
}

function buildDayItems(
	dayData: CalendarDay | undefined,
	toneMap: Map<string, number>,
	maxVisible: number,
	options: {
		showLessons: boolean
		showPayments: boolean
		showAdvances: boolean
		studentProfileBasePath?: string
		employeeProfileBasePath?: string
	},
): { visible: DayItem[]; hiddenCount: number } {
	const lessons = options.showLessons
		? sortLessons(dayData?.lessons ?? [])
		: []
	const groupStarts = options.showLessons ? (dayData?.groupStarts ?? []) : []
	const payments = options.showPayments ? (dayData?.payments ?? []) : []
	const advances = options.showAdvances ? (dayData?.advances ?? []) : []

	const items: DayItem[] = [
		...groupStarts.map(start => ({
			key: `start-${start.groupId}`,
			node: (
				<div className={styles.startBadge} title={start.groupName}>
					Старт · {start.groupName}
				</div>
			),
		})),
		...lessons.map(lesson => {
			const toneIndex = toneMap.get(lesson.groupId) ?? 0
			const titleParts = [
				lesson.groupName,
				`${lesson.timeStart}–${lesson.timeEnd}`,
				lesson.classroomName,
				lesson.topic || null,
			].filter(Boolean)
			return {
				key: lesson.id,
				node: (
					<article
						className={[styles.event, EVENT_TONES[toneIndex]].join(' ')}
						title={titleParts.join(' · ')}
					>
						<span className={styles.eventTitle}>{lesson.groupName}</span>
						<span className={styles.eventTime}>
							<ClockIcon />
							{lesson.timeStart} – {lesson.timeEnd}
						</span>
						{lesson.classroomName ? (
							<span className={styles.eventRoom}>
								<RoomIcon />
								{lesson.classroomName}
							</span>
						) : null}
					</article>
				),
			}
		}),
		...payments.map(payment => ({
			key: `pay-${payment.studentId}-${payment.plannedDate}`,
			node: (
				<CalendarPaymentBadge
					payment={payment}
					studentHref={
						options.studentProfileBasePath
							? `${options.studentProfileBasePath}/${payment.studentId}`
							: undefined
					}
				/>
			),
		})),
		...advances.map(advance => ({
			key: `adv-${advance.employeeId}-${advance.issuedAt}`,
			node: (
				<CalendarAdvanceBadge
					advance={advance}
					employeeHref={
						options.employeeProfileBasePath
							? `${options.employeeProfileBasePath}/${advance.employeeId}`
							: undefined
					}
				/>
			),
		})),
	]

	return {
		visible: items.slice(0, maxVisible),
		hiddenCount: Math.max(0, items.length - maxVisible),
	}
}

export function CalendarMonth({
	mode,
	year,
	month,
	weekDate,
	calendar,
	basePath,
	showLessons = true,
	showPayments = true,
	showAdvances = false,
	showLegend = true,
	queryExtras,
	studentProfileBasePath,
	employeeProfileBasePath,
	toolbarEnd,
}: CalendarMonthProps) {
	const today = toTodayValue()
	const todayDate = new Date()
	const todayWeekdayIndex = (todayDate.getDay() + 6) % 7
	const weekdays = getCalendarWeekdayLabels()
	const groups = showLessons ? collectGroups(calendar) : []
	const toneMap = buildGroupToneMap(groups)
	const legendItems = buildLegendItems(groups)
	const hasStarts =
		showLessons && calendar.days.some(day => day.groupStarts.length > 0)
	const hasPaymentsVisible =
		showPayments && calendar.days.some(day => day.payments.length > 0)
	const hasAdvancesVisible =
		showAdvances && calendar.days.some(day => day.advances.length > 0)
	const layerOptions = {
		showLessons,
		showPayments,
		showAdvances,
		studentProfileBasePath,
		employeeProfileBasePath,
	}

	const currentState: QueryState = {
		view: mode,
		year,
		month,
		date: weekDate,
	}

	/** «Сегодня» всегда открывает месяц — так видно, где мы сейчас */
	const todayState: QueryState = {
		view: 'month',
		year: todayDate.getFullYear(),
		month: todayDate.getMonth() + 1,
		date: today,
	}

	const daysByDate = new Map<string, CalendarDay>(
		calendar.days.map(day => [day.date, day]),
	)

	const href = (state: QueryState) => buildHref(basePath, state, queryExtras)

	let periodLabel = getCalendarMonthLabel(year, month)
	let prevHref = ''
	let nextHref = ''

	if (mode === 'month') {
		const prev = shiftMonth(year, month, -1)
		const next = shiftMonth(year, month, 1)
		periodLabel = getCalendarMonthLabel(year, month)
		prevHref = href({
			...currentState,
			year: prev.year,
			month: prev.month,
			date: `${prev.year}-${String(prev.month).padStart(2, '0')}-01`,
		})
		nextHref = href({
			...currentState,
			year: next.year,
			month: next.month,
			date: `${next.year}-${String(next.month).padStart(2, '0')}-01`,
		})
	} else if (mode === 'week') {
		const weekCells = getWeekGrid(weekDate)
		periodLabel = getCalendarWeekLabel(weekCells[0].date, weekCells[6].date)
		const prevDate = shiftWeek(weekDate, -1)
		const nextDate = shiftWeek(weekDate, 1)
		const [prevYear, prevMonth] = prevDate.split('-').map(Number)
		const [nextYear, nextMonth] = nextDate.split('-').map(Number)
		prevHref = href({
			view: 'week',
			year: prevYear,
			month: prevMonth,
			date: prevDate,
		})
		nextHref = href({
			view: 'week',
			year: nextYear,
			month: nextMonth,
			date: nextDate,
		})
	} else {
		periodLabel = String(year)
		prevHref = href({
			view: 'year',
			year: shiftYear(year, -1),
			month,
			date: `${shiftYear(year, -1)}-01-01`,
		})
		nextHref = href({
			view: 'year',
			year: shiftYear(year, 1),
			month,
			date: `${shiftYear(year, 1)}-01-01`,
		})
	}

	const modeLinks: Array<{ mode: CalendarViewMode; label: string }> = [
		{ mode: 'year', label: 'Год' },
		{ mode: 'month', label: 'Месяц' },
		{ mode: 'week', label: 'Неделя' },
	]

	return (
		<div className={styles.root}>
			<div className={styles.topBar}>
				<div className={styles.controls}>
					<div className={styles.modeSwitch} role='tablist' aria-label='Вид календаря'>
						{modeLinks.map(item => (
							<Link
								key={item.mode}
								scroll={false}
								href={href({
									...currentState,
									view: item.mode,
									date:
										item.mode === 'week'
											? currentState.date
											: item.mode === 'year'
												? `${year}-01-01`
												: `${year}-${String(month).padStart(2, '0')}-01`,
								})}
								className={[
									styles.modeLink,
									mode === item.mode ? styles.modeLinkActive : '',
								]
									.filter(Boolean)
									.join(' ')}
								aria-current={mode === item.mode ? 'page' : undefined}
							>
								{item.label}
							</Link>
						))}
					</div>

					<Link
						href={href(todayState)}
						scroll={false}
						className={styles.todayButton}
					>
						Сегодня
					</Link>
				</div>

				{showLegend ? (
					<div className={styles.legend} aria-label='Обозначения цветов'>
						{legendItems.map(item => (
							<span key={item.groupId} className={styles.legendItem}>
								<span
									className={[
										styles.legendSwatch,
										SWATCH_TONES[item.toneIndex],
									].join(' ')}
								/>
								{item.groupName}
							</span>
						))}
						{hasStarts ? (
							<span className={styles.legendItem}>
								<span
									className={[styles.legendSwatch, styles.legendSwatchStart].join(
										' ',
									)}
								/>
								Старт группы
							</span>
						) : null}
						{hasPaymentsVisible ? (
							<span className={styles.legendItem}>
								<span
									className={[
										styles.legendSwatch,
										styles.legendSwatchPayment,
									].join(' ')}
								/>
								Оплата
							</span>
						) : null}
						{hasAdvancesVisible ? (
							<span className={styles.legendItem}>
								<span
									className={[
										styles.legendSwatch,
										styles.legendSwatchAdvance,
									].join(' ')}
								/>
								Аванс сотруднику
							</span>
						) : null}
					</div>
				) : null}
			</div>

			<div className={styles.toolbar}>
				<p className={styles.todayLabel}>{formatTodayLabel()}</p>

				<div className={styles.monthNav}>
					<Link
						href={prevHref}
						scroll={false}
						className={styles.navButton}
						aria-label='Назад'
					>
						‹
					</Link>
					<p className={styles.monthLabel}>{periodLabel}</p>
					<Link
						href={nextHref}
						scroll={false}
						className={styles.navButton}
						aria-label='Вперёд'
					>
						›
					</Link>
				</div>

				<div className={styles.toolbarEnd}>
					{toolbarEnd ?? null}
				</div>
			</div>

			{mode === 'year' ? (
				<div className={styles.board}>
					<div className={styles.yearGrid}>
						{Array.from({ length: 12 }, (_, index) => {
							const monthNumber = index + 1
							const monthCells = getMonthGrid(year, monthNumber)

							return (
								<Link
									key={monthNumber}
									scroll={false}
									href={href({
										view: 'month',
										year,
										month: monthNumber,
										date: `${year}-${String(monthNumber).padStart(2, '0')}-01`,
									})}
									className={styles.yearMonth}
								>
									<p className={styles.yearMonthTitle}>
										{getCalendarMonthShortLabel(monthNumber)}
									</p>
									<div className={styles.yearMonthWeekdays}>
										{weekdays.map(label => (
											<span key={label}>{label}</span>
										))}
									</div>
									<div className={styles.yearMonthDays}>
										{monthCells.map(cell => {
											const dayData = daysByDate.get(cell.date)
											const firstLesson = showLessons
												? sortLessons(dayData?.lessons ?? [])[0]
												: undefined
											const toneIndex = firstLesson
												? (toneMap.get(firstLesson.groupId) ?? 0)
												: null
											const hasPaymentMark =
												showPayments && (dayData?.payments.length ?? 0) > 0
											const isToday = cell.date === today

											return (
												<span
													key={cell.date}
													className={[
														styles.yearDay,
														!cell.inCurrentMonth ? styles.yearDayMuted : '',
														isToday ? styles.yearDayToday : '',
														toneIndex !== null ? styles.yearDayHasLessons : '',
														toneIndex !== null ? EVENT_TONES[toneIndex] : '',
														hasPaymentMark && toneIndex === null
															? styles.yearDayHasPayment
															: '',
													]
														.filter(Boolean)
														.join(' ')}
												>
													{cell.inCurrentMonth ? cell.day : ''}
												</span>
											)
										})}
									</div>
								</Link>
							)
						})}
					</div>
				</div>
			) : null}

			{mode === 'month' ? (
				<div className={styles.board}>
					<div className={styles.weekdays}>
						{weekdays.map((label, index) => (
							<div
								key={label}
								className={[
									styles.weekday,
									index === todayWeekdayIndex ? styles.weekdayToday : '',
								]
									.filter(Boolean)
									.join(' ')}
							>
								{label}
							</div>
						))}
					</div>

					<div className={styles.grid}>
						{getMonthGrid(year, month).map(cell => {
							const isToday = cell.date === today
							const { visible, hiddenCount } = buildDayItems(
								daysByDate.get(cell.date),
								toneMap,
								3,
								layerOptions,
							)

							return (
								<div
									key={cell.date}
									className={[
										styles.cell,
										!cell.inCurrentMonth ? styles.cellMuted : '',
										isToday ? styles.cellToday : '',
									]
										.filter(Boolean)
										.join(' ')}
								>
									<span
										className={[
											styles.dayNumber,
											isToday ? styles.dayNumberToday : '',
										]
											.filter(Boolean)
											.join(' ')}
									>
										{String(cell.day).padStart(2, '0')}
									</span>

									<div className={styles.events}>
										{visible.map(item => (
											<div key={item.key}>{item.node}</div>
										))}
										{hiddenCount > 0 ? (
											<span className={styles.more}>+{hiddenCount} ещё</span>
										) : null}
									</div>
								</div>
							)
						})}
					</div>
				</div>
			) : null}

			{mode === 'week' ? (
				<div className={styles.board}>
					<div className={styles.weekdays}>
						{weekdays.map((label, index) => (
							<div
								key={label}
								className={[
									styles.weekday,
									index === todayWeekdayIndex ? styles.weekdayToday : '',
								]
									.filter(Boolean)
									.join(' ')}
							>
								{label}
							</div>
						))}
					</div>

					<div className={styles.weekGrid}>
						{getWeekGrid(weekDate).map(cell => {
							const isToday = cell.date === today
							const { visible, hiddenCount } = buildDayItems(
								daysByDate.get(cell.date),
								toneMap,
								12,
								layerOptions,
							)

							return (
								<div
									key={cell.date}
									className={[
										styles.cell,
										styles.weekCell,
										isToday ? styles.cellToday : '',
									]
										.filter(Boolean)
										.join(' ')}
								>
									<span
										className={[
											styles.dayNumber,
											isToday ? styles.dayNumberToday : '',
										]
											.filter(Boolean)
											.join(' ')}
									>
										{String(cell.day).padStart(2, '0')}
									</span>

									<div className={styles.events}>
										{visible.map(item => (
											<div key={item.key}>{item.node}</div>
										))}
										{hiddenCount > 0 ? (
											<span className={styles.more}>+{hiddenCount} ещё</span>
										) : null}
									</div>
								</div>
							)
						})}
					</div>
				</div>
			) : null}
		</div>
	)
}
