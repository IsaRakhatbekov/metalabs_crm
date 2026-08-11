/** Календарь менеджера: уроки групп и старты потоков. */

import { Suspense } from 'react'
import {
	CalendarMonth,
	CalendarPaymentDateFilter,
	CalendarScopeFilters,
	filterCalendarByPaymentDateRange,
	filterCalendarByScope,
	getCalendar,
	getMonthRange,
	getWeekRange,
	getYearRange,
	parseCalendarScopeIds,
	type CalendarPaymentItem,
	type CalendarViewMode,
} from '@/entities/calendar'
import { getClassrooms } from '@/entities/classroom'
import { getGroups } from '@/entities/group'
import { getPayments, resolveEffectivePaymentAmount } from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { ManagerCalendarLayers } from './ManagerCalendarLayers'
import styles from './page.module.scss'

type ManagerCalendarPageProps = {
	searchParams: Promise<{
		view?: string
		year?: string
		month?: string
		date?: string
		layers?: string
		groups?: string
		classrooms?: string
		paymentsFrom?: string
		paymentsTo?: string
	}>
}

type CalendarLayers = {
	lessons: boolean
	payments: boolean
	param: string
}

/** По умолчанию только уроки; оплаты включаются чекбоксом. */
function resolveLayers(layersParam?: string): CalendarLayers {
	if (!layersParam?.trim()) {
		return { lessons: true, payments: false, param: 'lessons' }
	}

	const parts = new Set(
		layersParam
			.split(',')
			.map(part => part.trim())
			.filter(Boolean),
	)

	const lessons = parts.has('lessons')
	const payments = parts.has('payments')

	if (!lessons && !payments) {
		return { lessons: true, payments: false, param: 'lessons' }
	}

	const param = [lessons ? 'lessons' : null, payments ? 'payments' : null]
		.filter(Boolean)
		.join(',')

	return { lessons, payments, param }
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
	const layers = resolveLayers(params.layers)
	const scopeGroupIds = parseCalendarScopeIds(params.groups)
	const scopeClassroomIds = parseCalendarScopeIds(params.classrooms)

	const range =
		mode === 'year'
			? getYearRange(year)
			: mode === 'week'
				? getWeekRange(date)
				: getMonthRange(year, month)

	const [groups, classrooms, payments, students] = await Promise.all([
		getGroups(),
		getClassrooms(),
		getPayments(),
		getStudents(),
	])
	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupsById = new Map(groups.map(group => [group.id, group.name]))
	const groupPriceById = new Map(groups.map(group => [group.id, group.price]))

	const calendarPayments: CalendarPaymentItem[] = payments.map(payment => {
		const student = studentsById.get(payment.studentId)
		const groupId = student?.groupId ?? ''
		const groupPrice = groupId ? groupPriceById.get(groupId) : undefined
		const amount = resolveEffectivePaymentAmount(
			payment,
			groupPrice,
			payment.nextPlannedDate,
		).amount
		return {
			studentId: payment.studentId,
			studentName: student?.fullName ?? payment.studentId,
			plannedDate: payment.nextPlannedDate,
			status: payment.status,
			amount,
			groupId,
			groupName: groupId ? (groupsById.get(groupId) ?? groupId) : '—',
		}
	})

	const calendarRaw = await getCalendar({
		mode,
		range,
		payments: calendarPayments,
	})

	const scoped = filterCalendarByScope(calendarRaw, {
		groupIds: scopeGroupIds,
		classroomIds: scopeClassroomIds,
		groupClassroomById: new Map(
			groups.map(group => [group.id, group.classroomId]),
		),
	})

	const calendar = filterCalendarByPaymentDateRange(scoped, {
		from: params.paymentsFrom,
		to: params.paymentsTo,
	})

	const queryExtras: Record<string, string> = { layers: layers.param }
	if (params.groups?.trim()) queryExtras.groups = params.groups.trim()
	if (params.classrooms?.trim()) {
		queryExtras.classrooms = params.classrooms.trim()
	}
	if (params.paymentsFrom?.trim()) {
		queryExtras.paymentsFrom = params.paymentsFrom.trim()
	}
	if (params.paymentsTo?.trim()) {
		queryExtras.paymentsTo = params.paymentsTo.trim()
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
				showLessons={layers.lessons}
				showPayments={layers.payments}
				showLegend={false}
				queryExtras={queryExtras}
				studentProfileBasePath='/manager/students'
				toolbarEnd={
					<Suspense fallback={null}>
						<CalendarScopeFilters
							beforeContent={
								<>
									<ManagerCalendarLayers />
									<CalendarPaymentDateFilter />
								</>
							}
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
				}
			/>
		</div>
	)
}
