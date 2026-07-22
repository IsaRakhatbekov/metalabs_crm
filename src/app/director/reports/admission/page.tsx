/** Отчёт: допуск на стажировку по школе / группе. */

import Link from 'next/link'
import { getGroups } from '@/entities/group'
import {
	calcAdmissionIndicators,
	DEFAULT_ADMISSION_THRESHOLD,
	getHomeworks,
} from '@/entities/homework'
import {
	calcStudentAttendancePercent,
	getLessons,
} from '@/entities/lesson'
import { getStudents } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { ReportEntitySelect } from '../ReportEntitySelect'
import styles from '../page.module.scss'

type AdmissionRow = {
	studentId: string
	fullName: string
	groupId: string
	groupName: string
	attendancePercent: number
	homeworkPercent: number
	examPercent: number
	admitted: boolean
}

type PageProps = {
	searchParams: Promise<{ groupId?: string }>
}

export default async function DirectorAdmissionReportPage({
	searchParams,
}: PageProps) {
	const { groupId = '' } = await searchParams

	const [groups, students, lessons, homeworks] = await Promise.all([
		getGroups(),
		getStudents(),
		getLessons(),
		getHomeworks(),
	])

	const groupById = new Map(groups.map(group => [group.id, group.name]))
	const groupOptions = [
		{ value: '', label: 'Все группы' },
		...groups
			.slice()
			.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
			.map(group => ({ value: group.id, label: group.name })),
	]

	const lessonsByGroup = new Map<string, typeof lessons>()
	for (const lesson of lessons) {
		const list = lessonsByGroup.get(lesson.groupId) ?? []
		list.push(lesson)
		lessonsByGroup.set(lesson.groupId, list)
	}

	const homeworksByGroup = new Map<string, typeof homeworks>()
	for (const homework of homeworks) {
		const list = homeworksByGroup.get(homework.groupId) ?? []
		list.push(homework)
		homeworksByGroup.set(homework.groupId, list)
	}

	const activeStudents = students.filter(student => {
		if (student.status !== 'active') return false
		if (groupId && student.groupId !== groupId) return false
		return true
	})

	const rows: AdmissionRow[] = activeStudents
		.map(student => {
			const groupLessons = lessonsByGroup.get(student.groupId) ?? []
			const groupHomeworks = homeworksByGroup.get(student.groupId) ?? []
			const attendancePercent = calcStudentAttendancePercent(
				student.id,
				groupLessons,
			)
			const admission = calcAdmissionIndicators(
				student.id,
				attendancePercent,
				groupHomeworks,
				DEFAULT_ADMISSION_THRESHOLD,
			)

			return {
				studentId: student.id,
				fullName: student.fullName,
				groupId: student.groupId,
				groupName: groupById.get(student.groupId) ?? student.groupId,
				attendancePercent: admission.attendancePercent,
				homeworkPercent: admission.homeworkPercent,
				examPercent: admission.examPercent,
				admitted: admission.admitted,
			}
		})
		.sort((a, b) => {
			if (a.admitted !== b.admitted) return a.admitted ? -1 : 1
			const minA = Math.min(
				a.attendancePercent,
				a.homeworkPercent,
				a.examPercent,
			)
			const minB = Math.min(
				b.attendancePercent,
				b.homeworkPercent,
				b.examPercent,
			)
			return minB - minA || a.fullName.localeCompare(b.fullName, 'ru')
		})

	const admittedCount = rows.filter(row => row.admitted).length
	const notAdmittedCount = rows.length - admittedCount

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<div className={styles.headerMain}>
					<BackLink href='/director/reports'>К отчётам</BackLink>
					<h1 className={styles.title}>Допуск на стажировку</h1>
				</div>
			</header>

			<div className={styles.toolbar}>
				<ReportEntitySelect
					label='Группа'
					paramName='groupId'
					basePath='/director/reports/admission'
					options={groupOptions}
					value={groupId}
					placeholder='Все группы'
				/>
			</div>

			<div className={styles.summaryGrid}>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Активных</span>
					<span className={styles.summaryValue}>{rows.length}</span>
				</div>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>На допуске</span>
					<span className={styles.summaryValue}>{admittedCount}</span>
				</div>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Ниже порога</span>
					<span className={styles.summaryValue}>{notAdmittedCount}</span>
				</div>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Порог</span>
					<span className={styles.summaryValue}>
						{DEFAULT_ADMISSION_THRESHOLD}%
					</span>
				</div>
			</div>

			<section className={styles.panel}>
				<div className={styles.panelHead}>
					<h2 className={styles.panelTitle}>Студенты</h2>
					<span className={styles.metaLine}>
						Посещаемость · ДЗ · экзамены ≥ {DEFAULT_ADMISSION_THRESHOLD}%
					</span>
				</div>

				{rows.length === 0 ? (
					<p className={styles.empty}>Нет активных студентов</p>
				) : (
					<div className={styles.tableFrame}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th scope='col'>Студент</th>
									<th scope='col'>Группа</th>
									<th scope='col'>Посещаемость</th>
									<th scope='col'>ДЗ</th>
									<th scope='col'>Экзамены</th>
									<th scope='col'>Допуск</th>
								</tr>
							</thead>
							<tbody>
								{rows.map(row => (
									<tr key={row.studentId}>
										<td>
											<Link
												href={`/director/students/${row.studentId}`}
												className={styles.nameLink}
											>
												{row.fullName}
											</Link>
										</td>
										<td>
											<Link
												href={`/director/groups/${row.groupId}`}
												className={styles.nameLink}
											>
												{row.groupName}
											</Link>
										</td>
										<td>{row.attendancePercent}%</td>
										<td>{row.homeworkPercent}%</td>
										<td>{row.examPercent}%</td>
										<td>
											<span
												className={[
													styles.badge,
													row.admitted ? styles.badgeOk : styles.badgeDanger,
												].join(' ')}
											>
												{row.admitted ? 'Допущен' : 'Нет'}
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</section>
	)
}
