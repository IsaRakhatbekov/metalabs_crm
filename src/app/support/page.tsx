/**
 * Обзор кабинета саппорта: профиль, графики по группам, календарь и сводка.
 */

import Link from 'next/link'
import { getEmployeeById } from '@/entities/employee'
import { getGroups, type GroupFull, type GroupStatus } from '@/entities/group'
import {
	calcMissedHomework,
	calcReturnedHomework,
	getHomeworksByGroupId,
	type HomeworkFull,
} from '@/entities/homework'
import {
	calcGroupCourseProgress,
	calcStudentAttendancePercent,
	getLessons,
	getLessonsByGroupId,
	type LessonFull,
} from '@/entities/lesson'
import { getPortfolios } from '@/entities/portfolio'
import {
	SupportOverviewCharts,
	type GroupProgressChart,
} from './SupportOverviewCharts'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

/** Ниже этого % посещаемости — в блок «нужно внимание». */
const LOW_ATTENDANCE_PERCENT = 80

const STATUS_LABEL: Record<GroupStatus, string> = {
	planned: 'Запланирована',
	active: 'Активна',
	completed: 'Завершена',
	archived: 'Архив',
}

const EMPLOYEE_STATUS_LABEL = {
	active: 'Активен',
	archived: 'Архив',
} as const

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

type AttentionItem = {
	studentId: string
	studentName: string
	groupId: string
	groupName: string
	attendancePercent: number
	missedHomework: number
	returnedHomework: number
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatShortDate(value: string): string {
	const [, month, day] = value.split('-')
	return `${day}.${month}`
}

function average(values: number[]): number {
	if (values.length === 0) return 0
	return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

function homeworkSubmitPercentForLesson(
	group: GroupFull,
	homeworks: HomeworkFull[],
	lessonId: string,
): number {
	const homework = homeworks.find(item => item.lessonId === lessonId)
	if (!homework) return 0

	const studentIds =
		homework.assignedStudentIds ?? group.students.map(student => student.id)
	if (studentIds.length === 0) return 0

	const submitted = studentIds.filter(studentId => {
		const submission = homework.submissions.find(
			item => item.studentId === studentId,
		)
		return Boolean(submission && submission.status !== 'not_submitted')
	}).length

	return Math.round((submitted / studentIds.length) * 100)
}

function buildGroupProgressCharts(
	groups: GroupFull[],
	lessonsByGroup: Map<string, LessonFull[]>,
	homeworksByGroup: Map<string, HomeworkFull[]>,
	today: string,
): GroupProgressChart[] {
	return groups.map(group => {
		const lessons = (lessonsByGroup.get(group.id) ?? [])
			.filter(lesson => lesson.date <= today)
			.sort((a, b) => a.date.localeCompare(b.date))
			.slice(-12)
		const homeworks = homeworksByGroup.get(group.id) ?? []

		const labels = lessons.map(lesson => formatShortDate(lesson.date))
		const attendance = lessons.map(lesson => {
			const total =
				lesson.attendance.length > 0
					? lesson.attendance.length
					: group.students.length
			if (total === 0) return 0
			const present = lesson.attendance.filter(
				item => item.status === 'present',
			).length
			return Math.round((present / total) * 100)
		})
		const homework = lessons.map(lesson =>
			homeworkSubmitPercentForLesson(group, homeworks, lesson.id),
		)

		return {
			id: group.id,
			name: group.name,
			studentCount: group.students.length,
			labels,
			attendance,
			homework,
			avgAttendance: average(attendance),
			avgHomework: average(homework),
		}
	})
}

function getInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean)
	if (parts.length === 0) return '?'
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
	return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}

function buildMonthGrid(anchor: string) {
	const [yearStr, monthStr] = anchor.split('-')
	const year = Number(yearStr)
	const month = Number(monthStr)
	const first = new Date(year, month - 1, 1)
	const daysInMonth = new Date(year, month, 0).getDate()
	const startWeekday = (first.getDay() + 6) % 7
	const cells: Array<{ date: string | null; day: number | null }> = []

	for (let i = 0; i < startWeekday; i += 1) {
		cells.push({ date: null, day: null })
	}

	for (let day = 1; day <= daysInMonth; day += 1) {
		const date = `${yearStr}-${monthStr}-${String(day).padStart(2, '0')}`
		cells.push({ date, day })
	}

	while (cells.length % 7 !== 0) {
		cells.push({ date: null, day: null })
	}

	return {
		label: first.toLocaleDateString('ru-RU', {
			month: 'long',
			year: 'numeric',
		}),
		cells,
	}
}

function buildAttentionItems(
	groups: GroupFull[],
	lessonsByGroup: Map<string, LessonFull[]>,
	homeworksByGroup: Map<string, HomeworkFull[]>,
): AttentionItem[] {
	const items: AttentionItem[] = []

	for (const group of groups) {
		const lessons = lessonsByGroup.get(group.id) ?? []
		const homeworks = homeworksByGroup.get(group.id) ?? []

		for (const student of group.students) {
			const attendancePercent = calcStudentAttendancePercent(
				student.id,
				lessons,
			)
			const { missed } = calcMissedHomework(student.id, homeworks)
			const returned = calcReturnedHomework(student.id, homeworks)

			const needsAttention =
				attendancePercent < LOW_ATTENDANCE_PERCENT ||
				missed > 0 ||
				returned > 0

			if (!needsAttention) continue

			items.push({
				studentId: student.id,
				studentName: student.name,
				groupId: group.id,
				groupName: group.name,
				attendancePercent,
				missedHomework: missed,
				returnedHomework: returned,
			})
		}
	}

	return items.sort((a, b) => {
		const scoreA =
			(a.attendancePercent < LOW_ATTENDANCE_PERCENT ? 1 : 0) +
			a.missedHomework +
			a.returnedHomework
		const scoreB =
			(b.attendancePercent < LOW_ATTENDANCE_PERCENT ? 1 : 0) +
			b.missedHomework +
			b.returnedHomework
		return scoreB - scoreA || a.attendancePercent - b.attendancePercent
	})
}

export default async function SupportPage() {
	const today = todayValue()
	const [employee, myGroups, todayLessonsAll, pendingPortfolios] =
		await Promise.all([
			getEmployeeById(CURRENT_SUPPORT_ID),
			getGroups({ supportId: CURRENT_SUPPORT_ID }),
			getLessons({ date: today }),
			getPortfolios({ status: 'pending' }),
		])

	const myGroupIds = new Set(myGroups.map(group => group.id))
	const groupById = new Map(myGroups.map(group => [group.id, group]))

	const todayLessons = todayLessonsAll
		.filter(lesson => myGroupIds.has(lesson.groupId))
		.sort((a, b) => a.timeStart.localeCompare(b.timeStart))

	const [lessonsByGroupEntries, homeworksByGroupEntries] = await Promise.all([
		Promise.all(
			myGroups.map(async group => {
				const lessons = await getLessonsByGroupId(group.id)
				return [group.id, lessons] as const
			}),
		),
		Promise.all(
			myGroups.map(async group => {
				const homeworks = await getHomeworksByGroupId(group.id)
				return [group.id, homeworks] as const
			}),
		),
	])

	const lessonsByGroup = new Map(lessonsByGroupEntries)
	const homeworksByGroup = new Map(homeworksByGroupEntries)
	const allLessons = [...lessonsByGroup.values()].flat()

	const studentsTotal = myGroups.reduce(
		(sum, group) => sum + group.students.length,
		0,
	)
	const pendingInMyGroups = pendingPortfolios.filter(item =>
		myGroupIds.has(item.groupId),
	).length

	const attentionItems = buildAttentionItems(
		myGroups,
		lessonsByGroup,
		homeworksByGroup,
	)

	let attendanceSum = 0
	let attendanceStudents = 0
	let missedHomework = 0
	let returnedHomework = 0
	let homeworkTotal = 0

	for (const group of myGroups) {
		const lessons = lessonsByGroup.get(group.id) ?? []
		const homeworks = homeworksByGroup.get(group.id) ?? []

		for (const student of group.students) {
			attendanceSum += calcStudentAttendancePercent(student.id, lessons)
			attendanceStudents += 1

			const missed = calcMissedHomework(student.id, homeworks, today)
			missedHomework += missed.missed
			homeworkTotal += missed.total
			returnedHomework += calcReturnedHomework(student.id, homeworks)
		}
	}

	const avgAttendancePercent =
		attendanceStudents === 0
			? 0
			: Math.round(attendanceSum / attendanceStudents)

	const groupsWithProgress = myGroups.map(group => {
		const lessons = lessonsByGroup.get(group.id) ?? []
		const progress = calcGroupCourseProgress(
			group.plannedLessonsCount,
			lessons,
		)
		return { group, progress, lessons }
	})

	const avgCourseProgress =
		groupsWithProgress.length === 0
			? 0
			: Math.round(
					groupsWithProgress.reduce((sum, item) => sum + item.progress, 0) /
						groupsWithProgress.length,
				)

	const plannedCount = myGroups.reduce(
		(sum, group) => sum + group.plannedLessonsCount,
		0,
	)
	const lessonDates = [...new Set(allLessons.map(lesson => lesson.date))].sort()
	const conductedCount = lessonDates.filter(date => date <= today).length

	const okHomework = Math.max(0, homeworkTotal - missedHomework)
	const homeworkDonePercent =
		homeworkTotal === 0
			? 100
			: Math.round((okHomework / homeworkTotal) * 100)

	const pastDates = lessonDates.filter(date => date <= today).slice(-12)
	const attendanceTrendLabels = pastDates.map(formatShortDate)
	const attendanceTrendValues = pastDates.map(date => {
		const dayLessons = allLessons.filter(lesson => lesson.date === date)
		let present = 0
		let total = 0

		for (const lesson of dayLessons) {
			for (const record of lesson.attendance) {
				total += 1
				if (record.status === 'present') present += 1
			}
		}

		return total === 0 ? 0 : Math.round((present / total) * 100)
	})

	const courseStart =
		myGroups
			.map(group => group.dates.start)
			.filter(Boolean)
			.sort()[0] ??
		lessonDates[0] ??
		today
	const courseEnd =
		myGroups
			.map(group => group.dates.end)
			.filter(Boolean)
			.sort()
			.at(-1) ??
		lessonDates[lessonDates.length - 1] ??
		today

	const groupCharts = buildGroupProgressCharts(
		myGroups,
		lessonsByGroup,
		homeworksByGroup,
		today,
	)

	const attentionByReason = {
		lowAttendance: attentionItems.filter(
			item => item.attendancePercent < LOW_ATTENDANCE_PERCENT,
		).length,
		missedHw: attentionItems.filter(item => item.missedHomework > 0).length,
		returnedHw: attentionItems.filter(item => item.returnedHomework > 0).length,
	}

	const month = buildMonthGrid(today)
	const lessonDateSet = new Set(lessonDates)
	const activeGroups = myGroups.filter(group => group.status === 'active').length

	if (!employee) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Сотрудник не найден</p>
			</div>
		)
	}

	return (
		<div className={styles.page}>
			<header className={styles.pageHeader}>
				<div>
					<p className={styles.breadcrumb}>Кабинет / Обзор</p>
					<h1 className={styles.pageTitle}>Кабинет саппорта</h1>
				</div>
			</header>

			<div className={styles.dashboard}>
				<div className={styles.leftColumn}>
					<article className={styles.profileCard}>
						<div className={styles.avatar} aria-hidden>
							{getInitials(employee.fullName)}
						</div>
						<h2 className={styles.profileName}>{employee.fullName}</h2>
						<p className={styles.profileRole}>Саппорт</p>
						<div className={styles.profileMeta}>
							<span
								className={[
									styles.statusBadge,
									styles[`status_${employee.status}`],
								].join(' ')}
							>
								{EMPLOYEE_STATUS_LABEL[employee.status]}
							</span>
						</div>

						<div className={styles.profileFacts}>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Группы</span>
								<span className={styles.factValue}>
									{myGroups.length} · активных {activeGroups}
								</span>
							</div>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Студенты</span>
								<span className={styles.factValue}>{studentsTotal}</span>
							</div>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Сегодня</span>
								<span className={styles.factValue}>
									{todayLessons.length === 0
										? 'Занятий нет'
										: `${todayLessons.length} занятий`}
								</span>
							</div>
						</div>
					</article>

					<article className={styles.infoCard}>
						<div className={styles.cardHead}>
							<h3 className={styles.cardTitle}>Сегодня</h3>
							{todayLessons.length > 0 ? (
								<Link href='/support/attendance' className={styles.sectionLink}>
									Все
								</Link>
							) : null}
						</div>

						{todayLessons.length === 0 ? (
							<p className={styles.inlineMuted}>Занятий на сегодня нет</p>
						) : (
							<ul className={styles.todayList}>
								{todayLessons.map(lesson => {
									const group = groupById.get(lesson.groupId)

									return (
										<li key={lesson.id}>
											<Link
												href={`/support/attendance/${lesson.groupId}?date=${today}`}
												className={styles.todayItem}
											>
												<div>
													<p className={styles.todayTime}>
														{lesson.timeStart}–{lesson.timeEnd}
													</p>
													<p className={styles.todayGroup}>
														{group?.name ?? lesson.groupId}
													</p>
												</div>
												<span className={styles.todayAction}>Отметить</span>
											</Link>
										</li>
									)
								})}
							</ul>
						)}
					</article>

					<article className={styles.infoCard}>
						<div className={styles.cardHead}>
							<h3 className={styles.cardTitle}>Нужно внимание</h3>
							<Link href='/support/students' className={styles.sectionLink}>
								Студенты
							</Link>
						</div>

						{attentionItems.length === 0 ? (
							<p className={styles.inlineMuted}>Пока без замечаний</p>
						) : (
							<ul className={styles.attentionList}>
								{attentionItems.slice(0, 5).map(item => (
									<li key={item.studentId}>
										<Link
											href={`/support/students/${item.studentId}`}
											className={styles.attentionItem}
										>
											<div className={styles.attentionText}>
												<p className={styles.attentionName}>
													{item.studentName}
												</p>
												<p className={styles.attentionMeta}>
													{item.groupName}
												</p>
											</div>
											<div className={styles.attentionReasons}>
												{item.attendancePercent < LOW_ATTENDANCE_PERCENT ? (
													<p className={styles.attentionReasonLine}>
														Посещение - {item.attendancePercent}%
													</p>
												) : null}
												{item.missedHomework > 0 ? (
													<p className={styles.attentionReasonLine}>
														Просрочено ДЗ - {item.missedHomework}
													</p>
												) : null}
												{item.returnedHomework > 0 ? (
													<p className={styles.attentionReasonLine}>
														Возврат ДЗ - {item.returnedHomework}
													</p>
												) : null}
											</div>
										</Link>
									</li>
								))}
							</ul>
						)}
					</article>
				</div>

				<div className={styles.middleColumn}>
					{myGroups.length === 0 ? (
						<p className={styles.empty}>Нет назначенных групп</p>
					) : (
						<SupportOverviewCharts
							avgCourseProgress={avgCourseProgress}
							attendanceTrendLabels={attendanceTrendLabels}
							attendanceTrendValues={attendanceTrendValues}
							missedHomework={missedHomework}
							returnedHomework={returnedHomework}
							okHomework={okHomework}
							homeworkTotal={homeworkTotal}
							lessonDates={lessonDates}
							today={today}
							courseStart={courseStart}
							courseEnd={courseEnd}
							conductedCount={conductedCount}
							plannedCount={plannedCount}
							groupCharts={groupCharts}
						/>
					)}
				</div>

				<aside className={styles.rightColumn}>
					<article className={styles.calendarCard}>
						<div className={styles.cardHead}>
							<h3 className={styles.cardTitle}>Календарь</h3>
							<p className={styles.calendarMonth}>{month.label}</p>
						</div>
						<p className={styles.calendarHint}>
							Акцентом отмечены дни, когда у ваших групп есть занятия
						</p>
						<div className={styles.weekdayRow}>
							{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => (
								<span key={day}>{day}</span>
							))}
						</div>
						<div className={styles.monthGrid}>
							{month.cells.map((cell, index) => {
								if (!cell.date || cell.day === null) {
									return (
										<span key={`empty-${index}`} className={styles.dayEmpty} />
									)
								}

								const isToday = cell.date === today
								const hasLesson = lessonDateSet.has(cell.date)

								return (
									<span
										key={cell.date}
										className={[
											styles.dayCell,
											hasLesson ? styles.dayLesson : '',
											isToday ? styles.dayToday : '',
										]
											.filter(Boolean)
											.join(' ')}
									>
										{cell.day}
									</span>
								)
							})}
						</div>
						<div className={styles.legend}>
							<span>
								<i className={styles.dotLesson} /> Урок
							</span>
							<span>
								<i className={styles.dotToday} /> Сегодня
							</span>
						</div>
					</article>

					<article className={styles.summaryCard}>
						<h3 className={styles.cardTitle}>Сводка</h3>
						<ul className={styles.summaryList}>
							<li>
								<span>Группы</span>
								<strong>{myGroups.length}</strong>
							</li>
							<li>
								<span>Студенты</span>
								<strong>{studentsTotal}</strong>
							</li>
							<li>
								<span>Посещаемость</span>
								<strong>{avgAttendancePercent}%</strong>
							</li>
							<li>
								<span>ДЗ сдано</span>
								<strong>{homeworkDonePercent}%</strong>
							</li>
							<li>
								<span>Портфолио</span>
								<strong>{pendingInMyGroups} на проверке</strong>
							</li>
							<li>
								<span>Занятий</span>
								<strong>
									{conductedCount} / {plannedCount}
								</strong>
							</li>
							{myGroups.slice(0, 3).map(group => (
								<li key={group.id}>
									<span>{group.name}</span>
									<strong>
										{STATUS_LABEL[group.status]} ·{' '}
										{group.schedule.days
											.map(day => DAY_LABEL[day] ?? day)
											.join(', ')}
									</strong>
								</li>
							))}
						</ul>

						{attentionItems.length === 0 ? (
							<div className={styles.summaryAttention}>
								<p className={styles.summaryAttentionTitle}>Нужно внимание</p>
								<p className={styles.summaryAttentionOk}>Пока всё в порядке</p>
							</div>
						) : (
							<div className={styles.summaryAttention}>
								<div className={styles.summaryAttentionHead}>
									<p className={styles.summaryAttentionTitle}>
										Нужно внимание
									</p>
									<Link
										href='/support/students'
										className={styles.sectionLink}
									>
										Все
									</Link>
								</div>
								<ul className={styles.summaryAttentionList}>
									{attentionByReason.lowAttendance > 0 ? (
										<li>
											<span>Низкая посещаемость</span>
											<strong>{attentionByReason.lowAttendance}</strong>
										</li>
									) : null}
									{attentionByReason.missedHw > 0 ? (
										<li>
											<span>Просрочено ДЗ</span>
											<strong>{attentionByReason.missedHw}</strong>
										</li>
									) : null}
									{attentionByReason.returnedHw > 0 ? (
										<li>
											<span>Возвраты ДЗ</span>
											<strong>{attentionByReason.returnedHw}</strong>
										</li>
									) : null}
								</ul>
								<ul className={styles.summaryAttentionPeople}>
									{attentionItems.slice(0, 3).map(item => (
										<li key={item.studentId}>
											<Link href={`/support/students/${item.studentId}`}>
												{item.studentName}
												<span>
													{item.groupName}
													{item.attendancePercent < LOW_ATTENDANCE_PERCENT
														? ` · посещение ${item.attendancePercent}%`
														: ''}
													{item.missedHomework > 0
														? ` · просрочено ДЗ ${item.missedHomework}`
														: ''}
													{item.returnedHomework > 0
														? ` · возврат ДЗ ${item.returnedHomework}`
														: ''}
												</span>
											</Link>
										</li>
									))}
								</ul>
							</div>
						)}
					</article>
				</aside>
			</div>
		</div>
	)
}
