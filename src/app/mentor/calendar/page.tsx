/** Календарь ментора: уроки только своих групп. */

import {
	CalendarMonth,
	getCalendar,
	getMonthRange,
	getWeekRange,
	getYearRange,
	type CalendarViewMode,
} from '@/entities/calendar'
import { getGroups } from '@/entities/group'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный ментор из моков. */
const CURRENT_MENTOR_ID = 'user-m1'

type MentorCalendarPageProps = {
	searchParams: Promise<{
		view?: string
		year?: string
		month?: string
		date?: string
	}>
}

function resolveView(viewParam?: string): CalendarViewMode {
	if (viewParam === 'year' || viewParam === 'week' || viewParam === 'month') {
		return viewParam
	}
	return 'month'
}

function resolveDateParts(params: {
	year?: string
	month?: string
	date?: string
}) {
	const now = new Date()
	const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

	const date =
		params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today

	const [dateYear, dateMonth] = date.split('-').map(Number)
	const year = Number(params.year) || dateYear || now.getFullYear()
	const month = Number(params.month) || dateMonth || now.getMonth() + 1

	if (
		!Number.isInteger(year) ||
		!Number.isInteger(month) ||
		month < 1 ||
		month > 12
	) {
		return {
			year: now.getFullYear(),
			month: now.getMonth() + 1,
			date: today,
		}
	}

	return { year, month, date }
}

export default async function MentorCalendarPage({
	searchParams,
}: MentorCalendarPageProps) {
	const params = await searchParams
	const mode = resolveView(params.view)
	const { year, month, date } = resolveDateParts(params)

	const groups = await getGroups()
	const myGroupIds = groups
		.filter(group => group.mentor.id === CURRENT_MENTOR_ID)
		.map(group => group.id)

	if (myGroupIds.length === 0) {
		return (
			<div className={styles.page}>
				<header className={styles.header}>
					<div>
						<h1 className={styles.title}>Календарь</h1>
						<p className={styles.subtitle}>Уроки ваших групп</p>
					</div>
				</header>
				<p className={styles.empty}>Нет назначенных групп</p>
			</div>
		)
	}

	const range =
		mode === 'year'
			? getYearRange(year)
			: mode === 'week'
				? getWeekRange(date)
				: getMonthRange(year, month)

	const calendar = await getCalendar({
		mode,
		range,
		groupIds: myGroupIds,
	})

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<div>
					<h1 className={styles.title}>Календарь</h1>
					<p className={styles.subtitle}>Уроки ваших групп</p>
				</div>
			</header>

			<CalendarMonth
				mode={mode}
				year={year}
				month={month}
				weekDate={date}
				calendar={calendar}
				basePath='/mentor/calendar'
			/>
		</div>
	)
}
