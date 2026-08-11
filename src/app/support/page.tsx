/**
 * Обзор кабинета саппорта: профиль, графики по группам, календарь и сводка.
 */

import Link from 'next/link'
import { getAttentionResolutions } from '@/entities/attention-resolution'
import { getEmployeeById } from '@/entities/employee'
import { getGroups, GroupStatusBadge, type GroupFull } from '@/entities/group'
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
	buildAttentionOverview,
	buildUpcomingBirthdays,
	filterUnresolvedAttention,
	getStudents,
	type ResolvedAttentionSnapshot,
} from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import { SupportOverviewCharts, type GroupProgressChart } from './SupportOverviewCharts'
import styles from './page.module.scss'

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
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

export default async function SupportPage() {
	const today = todayValue()
	const user = await getCurrentUser()
	const CURRENT_SUPPORT_ID = user?.profileId ?? ''
	const [employee, myGroupsRaw, todayLessonsAll, pendingPortfolios, allStudents, attentionResolutions] =
		await Promise.all([
			getEmployeeById(CURRENT_SUPPORT_ID),
			getGroups({ supportId: CURRENT_SUPPORT_ID }),
			getLessons({ date: today }),
			getPortfolios({ status: 'pending' }),
			getStudents(),
			getAttentionResolutions(),
		])

	// Отчисленные не должны считаться в «текущем составе» (счётчики, дефолтные
	// получатели ДЗ) — сама история уроков/посещаемости их всё равно не теряет.
	const myGroups = myGroupsRaw.map(group => ({
		...group,
		students: group.students.filter(student => student.status === 'active'),
	}))

	const myGroupIds = new Set(myGroups.map(group => group.id))
	const groupById = new Map(myGroups.map(group => [group.id, group]))
	const upcomingBirthdays = buildUpcomingBirthdays(
		allStudents.filter(student => myGroupIds.has(student.groupId)),
		today,
	)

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

	const resolvedSnapshotByStudentId = new Map<string, ResolvedAttentionSnapshot>()
	for (const resolution of attentionResolutions) {
		if (resolvedSnapshotByStudentId.has(resolution.studentId)) continue
		resolvedSnapshotByStudentId.set(resolution.studentId, {
			consecutiveMissedLessons: resolution.consecutiveMissedLessonsAtResolution,
			missedLessons: resolution.missedLessonsAtResolution,
			missedHomework: resolution.missedHomeworkAtResolution,
		})
	}

	const attentionOverview = filterUnresolvedAttention(
		buildAttentionOverview(myGroups, lessonsByGroup, homeworksByGroup),
		resolvedSnapshotByStudentId,
	)
	const phoneByStudentId = Object.fromEntries(
		allStudents.map(student => [student.id, student.phone]),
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

	const month = buildMonthGrid(today)
	const lessonDateSet = new Set(lessonDates)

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
				<div className={styles.middleColumn}>
					{myGroups.length === 0 ? (
						<p className={styles.empty}>Нет назначенных групп</p>
					) : (
						<SupportOverviewCharts
							avgCourseProgress={avgCourseProgress}
							attentionOverview={attentionOverview}
							phoneByStudentId={phoneByStudentId}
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

					{upcomingBirthdays.length > 0 ? (
						<article className={styles.infoCard}>
							<div className={styles.cardHead}>
								<h3 className={styles.cardTitle}>Дни рождения</h3>
							</div>
							<ul className={styles.todayList}>
								{upcomingBirthdays.map(item => (
									<li key={item.studentId}>
										<Link
											href={`/support/students/${item.studentId}`}
											className={styles.todayItem}
										>
											<div>
												<p className={styles.todayTime}>{item.fullName}</p>
												<p className={styles.todayGroup}>
													{groupById.get(item.groupId)?.name ?? item.groupId}
												</p>
											</div>
											<span className={styles.todayAction}>
												{item.daysUntil === 0
													? 'Сегодня'
													: item.daysUntil === 1
														? 'Завтра'
														: `Через ${item.daysUntil} дн.`}
											</span>
										</Link>
									</li>
								))}
							</ul>
						</article>
					) : null}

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
									<strong className={styles.groupStatusMeta}>
										<GroupStatusBadge status={group.status} />
										<span>
											{group.schedule.days
												.map(day => DAY_LABEL[day] ?? day)
												.join(', ')}
										</span>
									</strong>
								</li>
							))}
						</ul>
					</article>
				</aside>
			</div>
		</div>
	)
}
