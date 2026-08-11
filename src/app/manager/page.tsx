/**
 * Обзор кабинета менеджера: план, оплаты, должники, кто пропускает, календарь.
 */

import Link from 'next/link'
import { getAttentionResolutions } from '@/entities/attention-resolution'
import { getContracts } from '@/entities/contract'
import { EmployeePlanSummary, getEmployeeById } from '@/entities/employee'
import { getGroups, GROUP_STATUS_LABEL, type GroupStatus } from '@/entities/group'
import { getHomeworks, type HomeworkFull } from '@/entities/homework'
import { getLeaveReasons } from '@/entities/leave-reason'
import { getLessons, type LessonFull } from '@/entities/lesson'
import { calcMonthPaymentBuckets, getPayments } from '@/entities/payment'
import {
	buildAttentionOverview,
	filterUnresolvedAttention,
	getStudents,
	ResolveAttentionButton,
	RISK_MISSED_LESSONS,
	type ResolvedAttentionSnapshot,
} from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import { AttentionIcon } from '@/shared/ui/icons'
import styles from './page.module.scss'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function pluralizeLessons(count: number): string {
	const mod10 = count % 10
	const mod100 = count % 100
	if (mod10 === 1 && mod100 !== 11) return 'урок'
	if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return 'урока'
	return 'уроков'
}

function formatDisplayDate(value: string): string {
	const date = new Date(`${value}T12:00:00`)
	if (Number.isNaN(date.getTime())) return value

	return date.toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'short',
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

export default async function ManagerPage() {
	const today = todayValue()

	const user = await getCurrentUser()
	const [
		groups,
		students,
		payments,
		todayLessons,
		allLessons,
		homeworks,
		manager,
		attentionResolutions,
		studentLeaveReasons,
		submittedContracts,
	] = await Promise.all([
		getGroups(),
		getStudents(),
		getPayments(),
		getLessons({ date: today }),
		getLessons(),
		getHomeworks(),
		user?.profileId ? getEmployeeById(user.profileId) : Promise.resolve(null),
		getAttentionResolutions(),
		getLeaveReasons({ targetType: 'student' }),
		getContracts({ status: 'submitted' }),
	])

	const groupById = new Map(groups.map(group => [group.id, group]))
	const studentsById = new Map(students.map(student => [student.id, student]))

	/** Для отката записи прогресса плана — реальное отчисление студента. */
	const activeStudentOptions = students
		.filter(student => student.status === 'active')
		.map(student => ({
			id: student.id,
			label: `${student.fullName} — ${groupById.get(student.groupId)?.name ?? student.groupId}`,
		}))

	const lessonsByGroup = new Map<string, LessonFull[]>()
	for (const lesson of allLessons) {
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

	/** Самая свежая отметка на студента — resolutions отсортированы по убыванию даты. */
	const resolvedSnapshotByStudentId = new Map<string, ResolvedAttentionSnapshot>()
	for (const resolution of attentionResolutions) {
		if (resolvedSnapshotByStudentId.has(resolution.studentId)) continue
		resolvedSnapshotByStudentId.set(resolution.studentId, {
			consecutiveMissedLessons: resolution.consecutiveMissedLessonsAtResolution,
			missedLessons: resolution.missedLessonsAtResolution,
			missedHomework: resolution.missedHomeworkAtResolution,
		})
	}

	const missedInRow = filterUnresolvedAttention(
		buildAttentionOverview(groups, lessonsByGroup, homeworksByGroup),
		resolvedSnapshotByStudentId,
	)
		.filter(item => item.consecutiveMissedLessons >= RISK_MISSED_LESSONS)
		.sort((a, b) => b.consecutiveMissedLessons - a.consecutiveMissedLessons)

	const paymentBuckets = calcMonthPaymentBuckets(payments, today)

	const debtors = paymentBuckets.rows
		.filter(row => row.kind === 'overdue')
		.map(row => {
			const student = studentsById.get(row.studentId)
			return {
				paymentId: row.paymentId,
				studentId: row.studentId,
				fullName: student?.fullName ?? row.studentId,
				amount: row.amount,
				date: row.date,
			}
		})
		.slice(0, 5)

	const todayLessonsSorted = [...todayLessons].sort((a, b) =>
		a.timeStart.localeCompare(b.timeStart),
	)

	const lessonDateSet = new Set(allLessons.map(lesson => lesson.date))
	const month = buildMonthGrid(today)

	const contractsSorted = [...submittedContracts]
		.sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''))
		.slice(0, 5)

	const groupStatusCounts = groups.reduce(
		(acc, group) => {
			acc[group.status] = (acc[group.status] ?? 0) + 1
			return acc
		},
		{} as Partial<Record<GroupStatus, number>>,
	)

	return (
		<div className={styles.page}>
			<header className={styles.pageHeader}>
				<div>
					<p className={styles.breadcrumb}>Кабинет / Обзор</p>
					<h1 className={styles.pageTitle}>Кабинет менеджера</h1>
				</div>
			</header>

			<div className={styles.dashboard}>
				<div className={styles.leftColumn}>
					{manager ? (
						<EmployeePlanSummary
							employeeId={manager.id}
							plans={manager.plans}
							students={activeStudentOptions}
							leaveReasons={studentLeaveReasons}
						/>
					) : null}
				</div>

				<div className={styles.middleColumn}>
					<div className={styles.splitRow}>
						<article className={styles.infoCard}>
							<div className={styles.cardHead}>
								<h3 className={styles.cardTitle}>Должники</h3>
								<Link href='/manager/payments' className={styles.sectionLink}>
									Оплаты
								</Link>
							</div>

							{debtors.length === 0 ? (
								<p className={styles.inlineMuted}>Нет должников</p>
							) : (
								<ul className={styles.attentionList}>
									{debtors.map(item => (
										<li key={item.paymentId}>
											<Link
												href={`/manager/students/${item.studentId}`}
												className={styles.attentionItem}
											>
												<div className={styles.attentionText}>
													<p className={styles.attentionName}>
														{item.fullName}
													</p>
													<p className={styles.attentionMeta}>
														{formatDisplayDate(item.date)}
													</p>
												</div>
												<div className={styles.attentionReasons}>
													<p className={styles.attentionReasonLine}>
														{formatMoney(item.amount)}
													</p>
												</div>
											</Link>
										</li>
									))}
								</ul>
							)}
						</article>

						<article className={styles.infoCard}>
							<div className={styles.cardHead}>
								<h3 className={`${styles.cardTitle} ${styles.cardTitleIcon}`}>
									<AttentionIcon size={16} />
									Пропустили подряд
								</h3>
								<Link href='/manager/students' className={styles.sectionLink}>
									Студенты
								</Link>
							</div>

							{missedInRow.length === 0 ? (
								<p className={styles.inlineMuted}>Все посещают регулярно</p>
							) : (
								<ul className={styles.attentionList}>
									{missedInRow.slice(0, 5).map(item => (
										<li key={item.studentId} className={styles.attentionCard}>
											<Link
												href={`/manager/students/${item.studentId}`}
												className={styles.attentionCardLink}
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
													<p className={styles.attentionReasonLine}>
														Пропустил {item.consecutiveMissedLessons}{' '}
														{pluralizeLessons(item.consecutiveMissedLessons)}{' '}
														подряд
													</p>
												</div>
											</Link>
											<ResolveAttentionButton studentId={item.studentId} />
										</li>
									))}
								</ul>
							)}
						</article>
					</div>

					<article className={styles.infoCard}>
						<div className={styles.cardHead}>
							<h3 className={styles.cardTitle}>Договоры</h3>
							<Link href='/manager/contracts' className={styles.sectionLink}>
								Все
							</Link>
						</div>

						{contractsSorted.length === 0 ? (
							<p className={styles.inlineMuted}>Новых договоров нет</p>
						) : (
							<ul className={styles.attentionList}>
								{contractsSorted.map(item => (
									<li key={item.id}>
										<Link
											href={`/manager/contracts/${item.id}`}
											className={styles.attentionItem}
										>
											<div className={styles.attentionText}>
												<p className={styles.attentionName}>{item.fullName}</p>
												<p className={styles.attentionMeta}>{item.courseName}</p>
											</div>
											<div className={styles.attentionReasons}>
												<p className={styles.attentionReasonLine}>
													№ {item.contractNumber}
												</p>
											</div>
										</Link>
									</li>
								))}
							</ul>
						)}
					</article>
				</div>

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
						<Link href='/manager/calendar' className={styles.sectionLink}>
							Открыть календарь
						</Link>
					</article>

					<article className={styles.infoCard}>
						<div className={styles.cardHead}>
							<h3 className={styles.cardTitle}>Сегодня</h3>
							{todayLessonsSorted.length > 0 ? (
								<Link href='/manager/calendar' className={styles.sectionLink}>
									Календарь
								</Link>
							) : null}
						</div>

						{todayLessonsSorted.length === 0 ? (
							<p className={styles.inlineMuted}>Занятий нет</p>
						) : (
							<ul className={styles.todayList}>
								{todayLessonsSorted.slice(0, 5).map(lesson => {
									const group = groupById.get(lesson.groupId)

									return (
										<li key={lesson.id}>
											<Link
												href={`/manager/groups/${lesson.groupId}`}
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
												<span className={styles.todayAction}>Группа</span>
											</Link>
										</li>
									)
								})}
							</ul>
						)}
					</article>

					<article className={styles.summaryCard}>
						<div className={styles.cardHead}>
							<h3 className={styles.cardTitle}>Группы</h3>
							<Link href='/manager/groups' className={styles.sectionLink}>
								Все
							</Link>
						</div>
						<ul className={styles.summaryList}>
							{(
								['active', 'planned', 'completed', 'archived'] as GroupStatus[]
							).map(status => (
								<li key={status}>
									<span>{GROUP_STATUS_LABEL[status]}</span>
									<strong>{groupStatusCounts[status] ?? 0}</strong>
								</li>
							))}
							<li>
								<span>Всего</span>
								<strong>{groups.length}</strong>
							</li>
						</ul>
					</article>
				</aside>
			</div>
		</div>
	)
}
