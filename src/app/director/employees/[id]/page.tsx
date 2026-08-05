/** Карточка сотрудника для директора. */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
	calcEmployeeFinanceSummary,
	EMPLOYEE_ROLE_LABEL,
	formatEmployeeSalary,
	getEmployeeById,
	type EmployeeStatus,
} from '@/entities/employee'
import { getEmployeeSections } from '@/entities/employee-section'
import { getExpenses } from '@/entities/expense'
import { getGroups, GroupStatusBadge } from '@/entities/group'
import { getLeaveRecordByTargetId } from '@/entities/leave-record'
import {
	calcGroupCourseProgress,
	getLessons,
} from '@/entities/lesson'
import { getPositionById, getPositions } from '@/entities/position'
import { BackLink } from '@/shared/ui/BackLink'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { EmployeeEditPanel } from './EmployeeEditPanel'
import { EmployeeFinanceBlock } from './EmployeeFinanceBlock'
import { EmployeePlansBlock } from './EmployeePlansBlock'
import { EmployeeSalaryPaymentsBlock } from './EmployeeSalaryPaymentsBlock'
import styles from './page.module.scss'

type DirectorEmployeeDetailsPageProps = {
	params: Promise<{ id: string }>
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

const STATUS_LABEL: Record<EmployeeStatus, string> = {
	active: 'Активен',
	archived: 'В архиве',
}

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

function getInitials(fullName: string) {
	return fullName
		.split(' ')
		.slice(0, 2)
		.map(part => part[0])
		.join('')
		.toUpperCase()
}

function formatDays(days: string[]) {
	return days.map(day => DAY_LABEL[day] ?? day).join(' ')
}

function currentMonthKey(): string {
	const now = new Date()
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function formatMonthLabel(monthKey: string): string {
	const [year, month] = monthKey.split('-')
	const date = new Date(Number(year), Number(month) - 1, 1)
	const label = date.toLocaleDateString('ru-RU', {
		month: 'long',
		year: 'numeric',
	})
	return label.charAt(0).toUpperCase() + label.slice(1)
}

export default async function DirectorEmployeeDetailsPage({
	params,
}: DirectorEmployeeDetailsPageProps) {
	const { id } = await params
	const employee = await getEmployeeById(id)

	if (!employee) {
		notFound()
	}

	const [position, positions, employeeSections, employeeExpenses] =
		await Promise.all([
			getPositionById(employee.positionId),
			getPositions(),
			getEmployeeSections(),
			getExpenses({ employeeId: employee.id }),
		])
	const salaryPayments = employeeExpenses.filter(
		item => item.categoryLabel === 'Зарплаты',
	)

	const sectionNameById = new Map(
		employeeSections.map(section => [section.id, section.name]),
	)
	const sectionLabel =
		employee.filterSection === 'all'
			? 'Все'
			: (sectionNameById.get(employee.filterSection) ?? employee.filterSection)
	const dismissRecord =
		employee.status === 'archived'
			? await getLeaveRecordByTargetId('employee', employee.id)
			: null
	const isMentorOrSupport =
		position?.systemRole === 'mentor' ||
		position?.systemRole === 'support' ||
		(!position &&
			(employee.role === 'mentor' || employee.role === 'support'))

	const positionLabel =
		position?.name ?? EMPLOYEE_ROLE_LABEL[employee.role]

	const monthKey = currentMonthKey()
	const monthLabel = formatMonthLabel(monthKey)
	/**
	 * Оклад/авансы считаем для всех ролей — раньше это гейтилось !isMentorOrSupport,
	 * из-за чего у ментора/саппорта на карточке вообще не было ни истории оклада,
	 * ни авансов (только «Группы»), хотя сами авансы им прекрасно фиксировались.
	 */
	const finance = calcEmployeeFinanceSummary(employee, monthKey)

	let assignedGroups: Array<{
		id: string
		name: string
		status: Awaited<ReturnType<typeof getGroups>>[number]['status']
		roleInGroup: 'mentor' | 'support'
		days: string
		time: string
		progress: number
		lessonsConducted: number
		lessonsPlanned: number
	}> = []

	if (isMentorOrSupport) {
		const today = todayValue()
		const [groups, lessons] = await Promise.all([getGroups(), getLessons()])
		assignedGroups = groups
			.filter(
				group =>
					group.mentor.id === employee.id || group.support.id === employee.id,
			)
			.map(group => {
				const groupLessons = lessons.filter(
					lesson => lesson.groupId === group.id,
				)
				const roleInGroup =
					group.mentor.id === employee.id
						? ('mentor' as const)
						: ('support' as const)

				return {
					id: group.id,
					name: group.name,
					status: group.status,
					roleInGroup,
					days: formatDays(group.schedule.days),
					time: group.schedule.time,
					progress: calcGroupCourseProgress(
						group.plannedLessonsCount,
						groupLessons,
					),
					lessonsConducted: groupLessons.filter(
						lesson => lesson.date <= today,
					).length,
					lessonsPlanned: group.plannedLessonsCount,
				}
			})
	}

	const statusClass =
		employee.status === 'active' ? styles.statusActive : styles.statusArchived

	return (
		<section className={styles.page}>
			<div className={styles.topRow}>
				<BackLink href='/director/employees'>К сотрудникам</BackLink>
			</div>

			<header className={styles.heroCard}>
				<div className={styles.heroMain}>
					<span className={styles.avatar} aria-hidden>
						{getInitials(employee.fullName)}
					</span>
					<div className={styles.heroText}>
						<p className={styles.eyebrow}>{positionLabel}</p>
						<h1 className={styles.name}>{employee.fullName}</h1>
						<div className={styles.heroTags}>
							<span className={`${styles.statusPill} ${statusClass}`}>
								{STATUS_LABEL[employee.status]}
							</span>
							<span className={styles.sectionPill}>
								{sectionLabel}
							</span>
						</div>
					</div>
				</div>
				<div className={styles.heroSalary}>
					<span className={styles.heroSalaryLabel}>Оклад</span>
					<strong className={styles.heroSalaryValue}>
						{formatEmployeeSalary(employee.salary)}
					</strong>
				</div>
			</header>

			{employee.status === 'active' ? (
				<div className={styles.editRow}>
					<EmployeeEditPanel
						employee={employee}
						positions={positions}
						employeeSections={employeeSections}
					/>
				</div>
			) : null}

			{employee.status === 'archived' && dismissRecord ? (
				<p className={styles.dismissReason}>
					<span className={styles.dismissLabel}>Причина увольнения</span>
					{dismissRecord.reasonLabel}
					{dismissRecord.comment ? ` — ${dismissRecord.comment}` : ''}
				</p>
			) : null}

			<section className={styles.factsCard} aria-label='Контакты'>
				<div className={styles.fact}>
					<span className={styles.factLabel}>Телефон</span>
					<span className={styles.factValue}>
						{employee.phone || '—'}
					</span>
				</div>
				<div className={styles.fact}>
					<span className={styles.factLabel}>Логин</span>
					<span className={styles.factValue}>
						{employee.login ? `@${employee.login}` : '—'}
					</span>
				</div>
				<div className={styles.fact}>
					<span className={styles.factLabel}>Должность</span>
					<span className={styles.factValue}>{positionLabel}</span>
				</div>
				<div className={styles.fact}>
					<span className={styles.factLabel}>Раздел</span>
					<span className={styles.factValue}>
						{sectionLabel}
					</span>
				</div>
			</section>

			{isMentorOrSupport ? (
				<section className={styles.panel}>
					<div className={styles.panelHead}>
						<h2 className={styles.panelTitle}>Группы</h2>
						<span className={styles.panelCount}>
							{assignedGroups.length}
						</span>
					</div>

					{assignedGroups.length === 0 ? (
						<p className={styles.empty}>Нет назначенных групп</p>
					) : (
						<ul className={styles.groupList}>
							{assignedGroups.map(group => (
								<li key={group.id} className={styles.groupCard}>
									<div className={styles.groupTop}>
										<div className={styles.groupIdentity}>
											<Link
												href={`/director/groups/${group.id}`}
												className={styles.groupLink}
											>
												{group.name}
											</Link>
											<span className={styles.groupRole}>
												{group.roleInGroup === 'mentor'
													? 'Ментор'
													: 'Саппорт'}
											</span>
										</div>
										<GroupStatusBadge status={group.status} />
									</div>
									<div className={styles.groupMeta}>
										<span className={styles.schedule}>
											{group.days}
											<span className={styles.scheduleTime}>
												{group.time}
											</span>
										</span>
										<div className={styles.progressBlock}>
											<div className={styles.progressLabels}>
												<span className={styles.progressCount}>
													{group.lessonsConducted}/{group.lessonsPlanned}
												</span>
												<span className={styles.progressValue}>
													{group.progress}%
												</span>
											</div>
											<ProgressBar value={group.progress} />
										</div>
									</div>
								</li>
							))}
						</ul>
					)}
				</section>
			) : null}

			<EmployeeFinanceBlock
				employeeId={employee.id}
				salary={employee.salary}
				salaryHistory={employee.salaryHistory}
				advances={employee.advances}
				advancesTotal={finance.advancesTotal}
				advancesThisMonth={finance.advancesThisMonth}
				amountToPay={finance.amountToPay}
				monthLabel={monthLabel}
			/>

			{!isMentorOrSupport ? (
				<EmployeePlansBlock
					employeeId={employee.id}
					plans={employee.plans}
				/>
			) : null}

			<EmployeeSalaryPaymentsBlock payments={salaryPayments} />
		</section>
	)
}
