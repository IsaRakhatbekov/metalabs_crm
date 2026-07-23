import { getGroupById } from '@/entities/group'
import type { StudentGroupView } from '@/entities/group'
import {
	calcAdmissionIndicators,
	calcMissedHomework,
	calcReturnedHomework,
	getHomeworksByGroupId,
} from '@/entities/homework'
import {
	calcGroupCourseProgress,
	calcStudentAttendanceModes,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudentById } from '@/entities/student'
import type { StudentStatus } from '@/entities/student'
import { EmailIcon, PhoneIcon } from '@/shared/ui/icons'
import { StudentOverviewCharts } from './StudentOverviewCharts'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный студент из моков. */
const CURRENT_STUDENT_ID = 'user-st1'

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

const STATUS_LABEL: Record<StudentStatus, string> = {
	active: 'Активен',
	completed: 'Завершил',
	expelled: 'Отчислен',
}

const WEEKDAY_INDEX: Record<string, number> = {
	sun: 0,
	mon: 1,
	tue: 2,
	wed: 3,
	thu: 4,
	fri: 5,
	sat: 6,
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

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function getInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean)
	if (parts.length === 0) return '?'
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
	return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}

function toStudentGroupView(
	group: NonNullable<Awaited<ReturnType<typeof getGroupById>>>,
): StudentGroupView {
	return {
		name: group.name,
		schedule: group.schedule,
		mentor: group.mentor,
		support: group.support,
	}
}

function buildMonthGrid(anchor: string) {
	const [yearStr, monthStr] = anchor.split('-')
	const year = Number(yearStr)
	const month = Number(monthStr)
	const first = new Date(year, month - 1, 1)
	const daysInMonth = new Date(year, month, 0).getDate()
	const startWeekday = (first.getDay() + 6) % 7 // Monday-first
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
		label: first.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }),
		cells,
	}
}

export default async function StudentPage() {
	const student = await getStudentById(CURRENT_STUDENT_ID)

	if (!student) {
		return <p>Студент не найден</p>
	}

	const today = todayValue()
	const [groupFull, lessons, homeworks] = await Promise.all([
		getGroupById(student.groupId),
		getLessonsByGroupId(student.groupId),
		getHomeworksByGroupId(student.groupId),
	])
	const group = groupFull ? toStudentGroupView(groupFull) : null

	const plannedCount = groupFull?.plannedLessonsCount ?? 0
	const lessonDates = lessons.map(lesson => lesson.date).sort()
	const conductedCount = lessonDates.filter(date => date <= today).length
	const courseProgress = calcGroupCourseProgress(plannedCount, lessons)
	const courseStart = groupFull?.dates.start ?? lessonDates[0] ?? today
	const courseEnd =
		groupFull?.dates.end ?? lessonDates[lessonDates.length - 1] ?? today
	const attendancePercent = calcStudentAttendancePercent(student.id, lessons)
	const attendanceModes = calcStudentAttendanceModes(student.id, lessons)
	const missedHomework = calcMissedHomework(student.id, homeworks)
	const returnedHomework = calcReturnedHomework(student.id, homeworks)
	const admission = calcAdmissionIndicators(
		student.id,
		attendancePercent,
		homeworks,
	)

	const pastLessons = lessons
		.filter(lesson => lesson.date <= today)
		.sort((a, b) => a.date.localeCompare(b.date))
		.slice(-12)

	const attendanceTrendLabels = pastLessons.map(lesson =>
		formatShortDate(lesson.date),
	)
	const attendanceTrendValues = pastLessons.map(lesson => {
		const record = lesson.attendance.find(item => item.studentId === student.id)
		return record?.status === 'present' ? 1 : 0
	})

	const homeworkDonePercent =
		missedHomework.total === 0
			? 100
			: Math.round(
					((missedHomework.total - missedHomework.missed) / missedHomework.total) *
						100,
				)

	const month = buildMonthGrid(today)
	const lessonDateSet = new Set(lessonDates)
	const scheduleDayIndexes = new Set(
		(group?.schedule.days ?? []).map(day => WEEKDAY_INDEX[day] ?? -1),
	)

	return (
		<div className={styles.page}>
			<header className={styles.pageHeader}>
				<div>
					<p className={styles.breadcrumb}>Кабинет / Обзор</p>
					<h1 className={styles.pageTitle}>Профиль студента</h1>
				</div>
			</header>

			<div className={styles.dashboard}>
				{/* Left: profile + personal */}
				<div className={styles.leftColumn}>
					<article className={styles.profileCard}>
						<div className={styles.avatar} aria-hidden>
							{getInitials(student.fullName)}
						</div>
						<h2 className={styles.profileName}>{student.fullName}</h2>
						{group ? <p className={styles.profileRole}>{group.name}</p> : null}
						<div className={styles.profileMeta}>
							<span className={styles.metaId}>ID · {student.login}</span>
							<span
								className={[
									styles.statusBadge,
									styles[`status_${student.status}`],
								].join(' ')}
							>
								{STATUS_LABEL[student.status]}
							</span>
						</div>

						<div className={styles.profileFacts}>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Формат</span>
								<span className={styles.factValue}>Обучение в группе</span>
							</div>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Расписание</span>
								<span className={styles.factValue}>
									{group
										? `${group.schedule.days.map(d => DAY_LABEL[d] ?? d).join(', ')} · ${group.schedule.time}`
										: '—'}
								</span>
							</div>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Курс</span>
								<span className={styles.factValue}>
									{formatRuDate(courseStart)} — {formatRuDate(courseEnd)}
								</span>
							</div>
						</div>

						<div className={styles.socialRow}>
							<span className={styles.socialChip}>Портфолио</span>
							<span className={styles.socialChip}>GitHub</span>
							<span className={styles.socialChip}>LinkedIn</span>
						</div>
					</article>

					<article className={styles.infoCard}>
						<h3 className={styles.cardTitle}>Личные данные</h3>
						<ul className={styles.infoList}>
							<li className={styles.infoItem}>
								<span className={styles.infoIcon} aria-hidden>
									<EmailIcon size={18} />
								</span>
								<div>
									<p className={styles.infoLabel}>Email</p>
									<p className={styles.infoValue}>{student.gmail}</p>
								</div>
							</li>
							<li className={styles.infoItem}>
								<span className={styles.infoIcon} aria-hidden>
									<PhoneIcon size={18} />
								</span>
								<div>
									<p className={styles.infoLabel}>Телефон</p>
									<p className={styles.infoValue}>{student.phone}</p>
								</div>
							</li>
							<li className={styles.infoItem}>
								<span className={styles.infoIcon} aria-hidden>
									Pr
								</span>
								<div>
									<p className={styles.infoLabel}>Родитель</p>
									<p className={styles.infoValue}>
										{student.parentContacts.name}
									</p>
								</div>
							</li>
							<li className={styles.infoItem}>
								<span className={styles.infoIcon} aria-hidden>
									<PhoneIcon size={18} />
								</span>
								<div>
									<p className={styles.infoLabel}>Тел. родителя</p>
									<p className={styles.infoValue}>
										{student.parentContacts.phone}
									</p>
								</div>
							</li>
						</ul>
					</article>
				</div>

				{/* Middle: stats + charts */}
				<div className={styles.middleColumn}>
					{group ? (
						<StudentOverviewCharts
							attendancePercent={attendancePercent}
							attendanceModes={attendanceModes}
							attendanceTrendLabels={attendanceTrendLabels}
							attendanceTrendValues={attendanceTrendValues}
							conductedCount={conductedCount}
							plannedCount={plannedCount}
							courseProgress={courseProgress}
							courseStart={courseStart}
							courseEnd={courseEnd}
							lessonDates={lessonDates}
							today={today}
							missedHomework={missedHomework}
							returnedHomework={returnedHomework}
							homeworkDonePercent={homeworkDonePercent}
							admission={admission}
						/>
					) : (
						<p>Группа не найдена</p>
					)}
				</div>

				{/* Right: calendar + summary */}
				<aside className={styles.rightColumn}>
					<article className={styles.calendarCard}>
						<div className={styles.cardHead}>
							<h3 className={styles.cardTitle}>Календарь</h3>
							<p className={styles.calendarMonth}>{month.label}</p>
						</div>
						<div className={styles.weekdayRow}>
							{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => (
								<span key={day}>{day}</span>
							))}
						</div>
						<div className={styles.monthGrid}>
							{month.cells.map((cell, index) => {
								if (!cell.date || cell.day === null) {
									return <span key={`empty-${index}`} className={styles.dayEmpty} />
								}

								const isToday = cell.date === today
								const hasLesson = lessonDateSet.has(cell.date)
								const isPastLesson = hasLesson && cell.date <= today
								const isFutureLesson = hasLesson && cell.date > today
								const [y, m, d] = cell.date.split('-').map(Number)
								const weekday = new Date(y, m - 1, d).getDay()
								const isScheduleDay = scheduleDayIndexes.has(weekday)

								return (
									<span
										key={cell.date}
										className={[
											styles.dayCell,
											isToday ? styles.dayToday : '',
											isPastLesson ? styles.dayDone : '',
											isFutureLesson ? styles.dayPlanned : '',
											!hasLesson && isScheduleDay ? styles.daySchedule : '',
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
								<i className={styles.dotDone} /> Пройдено
							</span>
							<span>
								<i className={styles.dotPlanned} /> Запланировано
							</span>
							<span>
								<i className={styles.dotToday} /> Сегодня
							</span>
						</div>
					</article>

					{group ? (
						<article className={styles.summaryCard}>
							<h3 className={styles.cardTitle}>Сводка курса</h3>
							<ul className={styles.summaryList}>
								<li>
									<span>Группа</span>
									<strong>{group.name}</strong>
								</li>
								<li>
									<span>Ментор</span>
									<strong>{group.mentor.name}</strong>
								</li>
								<li>
									<span>Саппорт</span>
									<strong>{group.support.name}</strong>
								</li>
								<li>
									<span>Расписание</span>
									<strong>
										{group.schedule.days.map(d => DAY_LABEL[d] ?? d).join(', ')}
									</strong>
								</li>
								<li>
									<span>Время</span>
									<strong>{group.schedule.time}</strong>
								</li>
								<li>
									<span>Занятий</span>
									<strong>
										{conductedCount} / {plannedCount}
									</strong>
								</li>
								<li>
									<span>Посещаемость</span>
									<strong>{attendancePercent}%</strong>
								</li>
								<li>
									<span>ДЗ сдано</span>
									<strong>{homeworkDonePercent}%</strong>
								</li>
							</ul>
							<div className={styles.summaryTotal}>
								<span>Допуск на стажировку</span>
								<strong
									className={
										admission.admitted ? styles.admissionYes : styles.admissionNo
									}
								>
									{admission.admitted ? 'Допущен' : 'Пока нет'}
								</strong>
							</div>
						</article>
					) : null}
				</aside>
			</div>
		</div>
	)
}
