/** Раздел студентов директора: сводка, должники, риск по учёбе. */

import { getGroups } from '@/entities/group'
import {
	calcAdmissionIndicators,
	calcStudentStudyRisk,
	DEFAULT_ADMISSION_THRESHOLD,
	getHomeworks,
	type HomeworkFull,
	type StudyRiskLevel,
} from '@/entities/homework'
import {
	calcStudentAttendancePercent,
	getLessons,
	type LessonFull,
} from '@/entities/lesson'
import { calcMonthPaymentBuckets, getPayments } from '@/entities/payment'
import { getStudents, type StudentFull } from '@/entities/student'
import { DirectorStudentsDebtorsTable } from './DirectorStudentsDebtorsTable'
import { DirectorStudentsRiskTable } from './DirectorStudentsRiskTable'
import styles from './page.module.scss'

const RISK_LABEL: Record<Exclude<StudyRiskLevel, 'ok'>, string> = {
	struggling: 'Хромает',
	critical: 'Плохо',
}

type RiskRow = {
	studentId: string
	fullName: string
	groupName: string
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	level: Exclude<StudyRiskLevel, 'ok'>
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function buildRiskRows(
	students: StudentFull[],
	groupById: Map<string, string>,
	lessonsByGroup: Map<string, LessonFull[]>,
	homeworksByGroup: Map<string, HomeworkFull[]>,
): { riskRows: RiskRow[]; admittedCount: number } {
	const riskRows: RiskRow[] = []
	let admittedCount = 0

	for (const student of students) {
		if (student.status !== 'active') continue

		const lessons = lessonsByGroup.get(student.groupId) ?? []
		const homeworks = homeworksByGroup.get(student.groupId) ?? []
		const attendancePercent = calcStudentAttendancePercent(student.id, lessons)
		const admission = calcAdmissionIndicators(
			student.id,
			attendancePercent,
			homeworks,
			DEFAULT_ADMISSION_THRESHOLD,
		)
		const level = calcStudentStudyRisk(admission)

		if (level === 'ok') {
			admittedCount += 1
			continue
		}

		riskRows.push({
			studentId: student.id,
			fullName: student.fullName,
			groupName: groupById.get(student.groupId) ?? student.groupId,
			attendancePercent: admission.attendancePercent,
			homeworkPercent: admission.homeworkPercent,
			examPercent: admission.examPercent,
			level,
		})
	}

	riskRows.sort((a, b) => {
		if (a.level !== b.level) {
			return a.level === 'critical' ? -1 : 1
		}
		const minA = Math.min(a.attendancePercent, a.homeworkPercent, a.examPercent)
		const minB = Math.min(b.attendancePercent, b.homeworkPercent, b.examPercent)
		return minA - minB
	})

	return { riskRows, admittedCount }
}

export default async function DirectorStudentsPage() {
	const today = todayValue()

	const [students, groups, lessons, homeworks, payments] = await Promise.all([
		getStudents(),
		getGroups(),
		getLessons(),
		getHomeworks(),
		getPayments(),
	])

	const groupById = new Map(groups.map(group => [group.id, group.name]))
	const studentsById = new Map(students.map(student => [student.id, student]))

	const lessonsByGroup = new Map<string, LessonFull[]>()
	for (const lesson of lessons) {
		const list = lessonsByGroup.get(lesson.groupId) ?? []
		list.push(lesson)
		lessonsByGroup.set(lesson.groupId, list)
	}

	const homeworksByGroup = new Map<string, HomeworkFull[]>()
	for (const homework of homeworks) {
		const list = homeworksByGroup.get(homework.groupId) ?? []
		list.push(homework)
		homeworksByGroup.set(homework.groupId, list)
	}

	const { riskRows, admittedCount } = buildRiskRows(
		students,
		groupById,
		lessonsByGroup,
		homeworksByGroup,
	)
	const criticalCount = riskRows.filter(row => row.level === 'critical').length
	const strugglingCount = riskRows.filter(
		row => row.level === 'struggling',
	).length

	const paymentBuckets = calcMonthPaymentBuckets(payments, today)
	const debtorRows = paymentBuckets.rows
		.filter(row => row.kind === 'overdue')
		.map(row => {
			const student = studentsById.get(row.studentId)
			return {
				paymentId: row.paymentId,
				studentId: row.studentId,
				fullName: student?.fullName ?? row.studentId,
				phone: student?.phone ?? '—',
				date: row.date,
				dateLabel: formatRuDate(row.date),
			}
		})

	const activeCount = students.filter(student => student.status === 'active').length
	const summary = [
		{ label: 'Всего', value: students.length },
		{ label: 'Активных', value: activeCount },
		{ label: 'Должников', value: paymentBuckets.overdue.studentCount },
		{ label: 'На допуске', value: admittedCount },
		{ label: 'В риске', value: riskRows.length },
	]

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Студенты</h1>
				<span className={styles.count}>{students.length}</span>
			</header>

			<div className={styles.summaryGrid}>
				{summary.map(item => (
					<div key={item.label} className={styles.summaryCard}>
						<span className={styles.summaryLabel}>{item.label}</span>
						<span className={styles.summaryValue}>{item.value}</span>
					</div>
				))}
			</div>

			<section className={styles.debtorsSection}>
				<div className={styles.debtorsHead}>
					<h2 className={styles.debtorsTitle}>Должники</h2>
					<span className={styles.debtorsCount}>
						{paymentBuckets.overdue.studentCount}
					</span>
				</div>

				{debtorRows.length === 0 ? (
					<p className={styles.empty}>Нет должников</p>
				) : (
					<DirectorStudentsDebtorsTable rows={debtorRows} />
				)}
			</section>

			<section className={styles.riskSection}>
				<div className={styles.riskHead}>
					<h2 className={styles.riskTitle}>Риск по учёбе</h2>
					<div className={styles.riskMeta}>
						<span className={styles.riskMetaCritical}>
							Плохо {criticalCount}
						</span>
						<span className={styles.riskMetaStruggling}>
							Хромает {strugglingCount}
						</span>
					</div>
				</div>

				{riskRows.length === 0 ? (
					<p className={styles.empty}>Нет студентов в риске</p>
				) : (
					<DirectorStudentsRiskTable
						rows={riskRows.map(row => ({
							...row,
							levelLabel: RISK_LABEL[row.level],
						}))}
					/>
				)}
			</section>
		</section>
	)
}
