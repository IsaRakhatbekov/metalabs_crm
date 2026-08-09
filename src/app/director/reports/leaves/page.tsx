/**
 * Отчёт директора «Причины ухода» (DIR5): раньше студенты и сотрудники были
 * смешаны в одном блоке — непонятно, где чья причина. Теперь два отдельных
 * блока (студенты / сотрудники), у каждого свой фильтр по датам (от—до).
 */

import { getLeaveRecords, type LeaveRecordFull } from '@/entities/leave-record'
import { getLeaveReasons } from '@/entities/leave-reason'
import { BackLink } from '@/shared/ui/BackLink'
import { LeaveReasonsSection } from './LeaveReasonsSection'
import styles from '../page.module.scss'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function validDate(value?: string): string {
	return value && DATE_RE.test(value) ? value : ''
}

function filterByDateRange(
	records: LeaveRecordFull[],
	from: string,
	to: string,
): LeaveRecordFull[] {
	if (!from && !to) return records
	return records.filter(record => {
		const date = record.recordedAt.slice(0, 10)
		if (from && date < from) return false
		if (to && date > to) return false
		return true
	})
}

type PageProps = {
	searchParams: Promise<{
		studentFrom?: string
		studentTo?: string
		employeeFrom?: string
		employeeTo?: string
	}>
}

export default async function DirectorLeaveReasonsReportPage({
	searchParams,
}: PageProps) {
	const params = await searchParams
	const studentFrom = validDate(params.studentFrom)
	const studentTo = validDate(params.studentTo)
	const employeeFrom = validDate(params.employeeFrom)
	const employeeTo = validDate(params.employeeTo)

	const [allRecords, studentReasons, employeeReasons] = await Promise.all([
		getLeaveRecords(),
		getLeaveReasons({ targetType: 'student' }),
		getLeaveReasons({ targetType: 'employee' }),
	])
	const studentRecords = filterByDateRange(
		allRecords.filter(record => record.targetType === 'student'),
		studentFrom,
		studentTo,
	)
	const employeeRecords = filterByDateRange(
		allRecords.filter(record => record.targetType === 'employee'),
		employeeFrom,
		employeeTo,
	)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href='/director/reports'>К отчётам</BackLink>
					<h1 className={styles.title}>Причины ухода</h1>
				</div>
			</header>

			<LeaveReasonsSection
				title='Студенты'
				countLabel='Количество студентов'
				reasons={studentReasons}
				records={studentRecords}
				paramPrefix='student'
				fromValue={studentFrom}
				toValue={studentTo}
			/>

			<LeaveReasonsSection
				title='Сотрудники'
				countLabel='Количество сотрудников'
				reasons={employeeReasons}
				records={employeeRecords}
				paramPrefix='employee'
				fromValue={employeeFrom}
				toValue={employeeTo}
			/>
		</section>
	)
}
