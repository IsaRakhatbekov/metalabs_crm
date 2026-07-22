/** Календарь директора: уроки всех групп, старты потоков и плановые оплаты. */

import { Suspense } from 'react'
import {
	CalendarMonth,
	getCalendar,
	getMonthRange,
	getWeekRange,
	getYearRange,
	type CalendarPaymentItem,
	type CalendarViewMode,
} from '@/entities/calendar'
import { getGroups } from '@/entities/group'
import { getPayments } from '@/entities/payment'
import { getStudents } from '@/entities/student'
import { DirectorCalendarLayers } from './DirectorCalendarLayers'
import styles from './page.module.scss'

type DirectorCalendarPageProps = {
	searchParams: Promise<{
		view?: string
		year?: string
		month?: string
		date?: string
		layers?: string
	}>
}

type CalendarLayers = {
	lessons: boolean
	payments: boolean
	param: string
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

export default async function DirectorCalendarPage({
	searchParams,
}: DirectorCalendarPageProps) {
	const params = await searchParams
	const mode = resolveView(params.view)
	const { year, month, date } = resolveDateParts(params)
	const layers = resolveLayers(params.layers)

	const range =
		mode === 'year'
			? getYearRange(year)
			: mode === 'week'
				? getWeekRange(date)
				: getMonthRange(year, month)

	const [payments, students, groups] = await Promise.all([
		getPayments(),
		getStudents(),
		getGroups(),
	])
	const studentsById = new Map(students.map(student => [student.id, student]))
	const groupsById = new Map(groups.map(group => [group.id, group.name]))

	const calendarPayments: CalendarPaymentItem[] = payments.map(payment => {
		const student = studentsById.get(payment.studentId)
		return {
			studentId: payment.studentId,
			studentName: student?.fullName ?? payment.studentId,
			plannedDate: payment.nextPlannedDate,
			status: payment.status,
			amount: payment.amount,
			groupName: student
				? (groupsById.get(student.groupId) ?? student.groupId)
				: '—',
		}
	})

	const calendar = await getCalendar({
		mode,
		range,
		payments: calendarPayments,
	})

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<div>
					<h1 className={styles.title}>Календарь</h1>
					<p className={styles.subtitle}>
						Уроки всех групп, старты потоков и даты оплаты
					</p>
				</div>
			</header>

			<CalendarMonth
				mode={mode}
				year={year}
				month={month}
				weekDate={date}
				calendar={calendar}
				basePath='/director/calendar'
				showLessons={layers.lessons}
				showPayments={layers.payments}
				queryExtras={{ layers: layers.param }}
				studentProfileBasePath='/director/students'
				toolbarEnd={
					<Suspense fallback={null}>
						<DirectorCalendarLayers />
					</Suspense>
				}
			/>
		</div>
	)
}
