/**
 * Обзор кабинета менеджера: профиль, оплаты, должники, риск, календарь.
 */

import Link from 'next/link'
import { getGroups, GROUP_STATUS_LABEL, type GroupStatus } from '@/entities/group'
import { getHomeworks } from '@/entities/homework'
import { getLessons } from '@/entities/lesson'
import { calcMonthPaymentBuckets, getPayments } from '@/entities/payment'
import { buildStudentsDashboard, getStudents } from '@/entities/student'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный менеджер. */
const CURRENT_MANAGER = {
	id: 'user-mgr1',
	fullName: 'Айгерим Сатарова',
	status: 'active' as const,
}

const EMPLOYEE_STATUS_LABEL = {
	active: 'Активен',
	archived: 'Архив',
} as const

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

function formatDisplayDate(value: string): string {
	const date = new Date(`${value}T12:00:00`)
	if (Number.isNaN(date.getTime())) return value

	return date.toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'short',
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

export default async function ManagerPage() {
	const today = todayValue()

	const [groups, students, payments, todayLessons, allLessons, homeworks] =
		await Promise.all([
			getGroups(),
			getStudents(),
			getPayments(),
			getLessons({ date: today }),
			getLessons(),
			getHomeworks(),
		])

	const groupById = new Map(groups.map(group => [group.id, group]))
	const studentsById = new Map(students.map(student => [student.id, student]))

	const paymentBuckets = calcMonthPaymentBuckets(payments, today)
	const dashboard = buildStudentsDashboard({
		students,
		groups,
		lessons: allLessons,
		homeworks,
		payments,
		today,
	})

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

	const riskRows = dashboard.riskRows.slice(0, 6)

	const todayLessonsSorted = [...todayLessons].sort((a, b) =>
		a.timeStart.localeCompare(b.timeStart),
	)

	const lessonDateSet = new Set(allLessons.map(lesson => lesson.date))
	const month = buildMonthGrid(today)

	const groupStatusCounts = groups.reduce(
		(acc, group) => {
			acc[group.status] = (acc[group.status] ?? 0) + 1
			return acc
		},
		{} as Partial<Record<GroupStatus, number>>,
	)

	const activeGroups = groupStatusCounts.active ?? 0
	const activeStudents = students.filter(
		student => student.status === 'active',
	).length

	const paymentKpis = [
		{
			label: 'Должники',
			count: paymentBuckets.overdue.studentCount,
			sum: paymentBuckets.overdue.amountSum,
			tone: 'danger' as const,
			href: '/manager/payments',
		},
		{
			label: 'Ожидается',
			count: paymentBuckets.awaiting.studentCount,
			sum: paymentBuckets.awaiting.amountSum,
			tone: 'warn' as const,
			href: '/manager/payments',
		},
		{
			label: 'Оплатили',
			count: paymentBuckets.paid.studentCount,
			sum: paymentBuckets.paid.amountSum,
			tone: 'ok' as const,
			href: '/manager/payments',
		},
	]

	const quickLinks = [
		{ href: '/manager/payments', label: 'Оплаты' },
		{ href: '/manager/students', label: 'Студенты' },
		{ href: '/manager/employees', label: 'Сотрудники' },
		{ href: '/manager/groups', label: 'Группы' },
	]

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
					<article className={styles.profileCard}>
						<div className={styles.avatar} aria-hidden>
							{getInitials(CURRENT_MANAGER.fullName)}
						</div>
						<h2 className={styles.profileName}>{CURRENT_MANAGER.fullName}</h2>
						<p className={styles.profileRole}>Менеджер</p>
						<div className={styles.profileMeta}>
							<span
								className={[
									styles.statusBadge,
									styles[`status_${CURRENT_MANAGER.status}`],
								].join(' ')}
							>
								{EMPLOYEE_STATUS_LABEL[CURRENT_MANAGER.status]}
							</span>
						</div>

						<div className={styles.profileFacts}>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Группы</span>
								<span className={styles.factValue}>
									{groups.length} · активных {activeGroups}
								</span>
							</div>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Студенты</span>
								<span className={styles.factValue}>
									{students.length} · активных {activeStudents}
								</span>
							</div>
							<div className={styles.fact}>
								<span className={styles.factLabel}>Должники</span>
								<span className={styles.factValue}>
									{paymentBuckets.overdue.studentCount}
								</span>
							</div>
						</div>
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
												<p className={styles.attentionName}>{item.fullName}</p>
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
				</div>

				<div className={styles.middleColumn}>
					<div className={styles.kpiGrid}>
						{paymentKpis.map(item => (
							<Link
								key={item.label}
								href={item.href}
								className={[
									styles.kpiCard,
									item.tone === 'danger' ? styles.kpiDanger : '',
									item.tone === 'warn' ? styles.kpiWarn : '',
									item.tone === 'ok' ? styles.kpiOk : '',
								]
									.filter(Boolean)
									.join(' ')}
							>
								<span className={styles.kpiLabel}>{item.label}</span>
								<span className={styles.kpiValue}>{item.count}</span>
								<span className={styles.kpiSum}>{formatMoney(item.sum)}</span>
							</Link>
						))}
					</div>

					<article className={styles.panelCard}>
						<div className={styles.cardHead}>
							<h3 className={styles.cardTitle}>Риск по учёбе</h3>
							<div className={styles.riskMeta}>
								<span className={styles.riskMetaCritical}>
									Плохо {dashboard.criticalCount}
								</span>
								<span className={styles.riskMetaStruggling}>
									Хромает {dashboard.strugglingCount}
								</span>
							</div>
						</div>

						{riskRows.length === 0 ? (
							<p className={styles.inlineMuted}>Нет студентов в риске</p>
						) : (
							<ul className={styles.riskList}>
								{riskRows.map(row => (
									<li key={row.studentId}>
										<Link
											href={`/manager/students/${row.studentId}`}
											className={styles.riskItem}
										>
											<div className={styles.riskText}>
												<p className={styles.riskName}>{row.fullName}</p>
												<p className={styles.riskGroup}>{row.groupName}</p>
											</div>
											<div className={styles.riskStats}>
												<span>
													{row.attendancePercent}% / {row.homeworkPercent}% /{' '}
													{row.examPercent}%
												</span>
												<span
													className={[
														styles.riskBadge,
														row.level === 'critical'
															? styles.riskBadgeCritical
															: styles.riskBadgeStruggling,
													].join(' ')}
												>
													{row.levelLabel}
												</span>
											</div>
										</Link>
									</li>
								))}
							</ul>
						)}

						{dashboard.riskRows.length > riskRows.length ? (
							<Link href='/manager/students' className={styles.sectionLink}>
								Все в риске · {dashboard.riskRows.length}
							</Link>
						) : null}
					</article>

					<article className={styles.panelCard}>
						<h3 className={styles.cardTitle}>Разделы</h3>
						<div className={styles.quickLinks}>
							{quickLinks.map(link => (
								<Link
									key={link.href}
									href={link.href}
									className={styles.quickLink}
								>
									{link.label}
								</Link>
							))}
						</div>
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
