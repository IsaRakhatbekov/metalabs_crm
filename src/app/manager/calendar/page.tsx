/** Календарь менеджера: уроки групп и старты потоков. */

import { Suspense } from 'react'
import {
	CalendarMonth,
	CalendarScopeFilters,
	filterCalendarByScope,
	getCalendar,
	getMonthRange,
	getWeekRange,
	getYearRange,
	parseCalendarScopeIds,
	type CalendarViewMode,
} from '@/entities/calendar'
import { getClassrooms } from '@/entities/classroom'
import { getGroups } from '@/entities/group'
import styles from './page.module.scss'

type ManagerCalendarPageProps = {
	searchParams: Promise<{
		view?: string
		year?: string
		month?: string
		date?: string
		groups?: string
		classrooms?: string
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

export default async function ManagerCalendarPage({
	searchParams,
}: ManagerCalendarPageProps) {
	const params = await searchParams
	const mode = resolveView(params.view)
	const { year, month, date } = resolveDateParts(params)
	const scopeGroupIds = parseCalendarScopeIds(params.groups)
	const scopeClassroomIds = parseCalendarScopeIds(params.classrooms)

	const range =
		mode === 'year'
			? getYearRange(year)
			: mode === 'week'
				? getWeekRange(date)
				: getMonthRange(year, month)

	const [groups, classrooms] = await Promise.all([
		getGroups(),
		getClassrooms(),
	])

	const calendarRaw = await getCalendar({
		mode,
		range,
	})

	const calendar = filterCalendarByScope(calendarRaw, {
		groupIds: scopeGroupIds,
		classroomIds: scopeClassroomIds,
		groupClassroomById: new Map(
			groups.map(group => [group.id, group.classroomId]),
		),
	})

	const queryExtras: Record<string, string> = {}
	if (params.groups?.trim()) queryExtras.groups = params.groups.trim()
	if (params.classrooms?.trim()) {
		queryExtras.classrooms = params.classrooms.trim()
	}

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<div>
					<h1 className={styles.title}>Календарь</h1>
					<p className={styles.subtitle}>
						Уроки всех групп и старты новых потоков
					</p>
				</div>
			</header>

			<CalendarMonth
				mode={mode}
				year={year}
				month={month}
				weekDate={date}
				calendar={calendar}
				basePath='/manager/calendar'
				showPayments={false}
				queryExtras={queryExtras}
				toolbarEnd={
					<div className={styles.toolbarFilters}>
						<Suspense fallback={null}>
							<CalendarScopeFilters
								groups={groups.map(group => ({
									id: group.id,
									label: group.name,
								}))}
								classrooms={classrooms.map(room => ({
									id: room.id,
									label: room.name,
								}))}
							/>
						</Suspense>
					</div>
				}
			/>
		</div>
	)
}
