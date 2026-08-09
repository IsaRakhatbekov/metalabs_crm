/** Карточка сотрудника для директора. */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
	calcEmployeeFinanceSummary,
	EMPLOYEE_ROLE_LABEL,
	formatEmployeeSalary,
	getEmployeeById,
	getEmployees,
	type EmployeeStatus,
} from '@/entities/employee'
import {
	getAbsenceRecords,
	sumDeductionInMonth,
	sumExtraLessonsInMonth,
	sumSubstituteBonusInMonth,
} from '@/entities/employee-attendance'
import { getEmployeeSections } from '@/entities/employee-section'
import { getExpenses } from '@/entities/expense'
import { getGroups, GroupStatusBadge } from '@/entities/group'
import { getLeaveRecordByTargetId } from '@/entities/leave-record'
import { getLeaveReasons } from '@/entities/leave-reason'
import {
	calcGroupCourseProgress,
	getLessons,
} from '@/entities/lesson'
import { getPositionById, getPositions } from '@/entities/position'
import { getStudents } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { EmployeeAbsenceBlock } from './EmployeeAbsenceBlock'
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

/** YYYY-MM следующего месяца — для превью «плановой ЗП» на следующий период. */
function nextMonthKey(monthKey: string): string {
	const [year, month] = monthKey.split('-').map(Number)
	const nextMonth = month === 12 ? 1 : month + 1
	const nextYear = month === 12 ? year + 1 : year
	return `${nextYear}-${String(nextMonth).padStart(2, '0')}`
}

export default async function DirectorEmployeeDetailsPage({
	params,
}: DirectorEmployeeDetailsPageProps) {
	const { id } = await params
	const employee = await getEmployeeById(id)

	if (!employee) {
		notFound()
	}

	const [
		position,
		positions,
		employeeSections,
		employeeExpenses,
		allAbsenceRecords,
		allEmployees,
		allStudents,
		allGroupsForStudents,
		studentLeaveReasons,
	] = await Promise.all([
		getPositionById(employee.positionId),
		getPositions(),
		getEmployeeSections(),
		getExpenses({ employeeId: employee.id }),
		getAbsenceRecords(),
		getEmployees({ status: 'active' }),
		getStudents(),
		getGroups(),
		getLeaveReasons({ targetType: 'student' }),
	])
	const groupNameById = new Map(
		allGroupsForStudents.map(group => [group.id, group.name]),
	)
	/** Для отката записи прогресса плана — реальное отчисление студента. */
	const activeStudentOptions = allStudents
		.filter(student => student.status === 'active')
		.map(student => ({
			id: student.id,
			label: `${student.fullName} — ${groupNameById.get(student.groupId) ?? student.groupId}`,
		}))
	const salaryPayments = employeeExpenses.filter(
		item => item.categoryLabel === 'Зарплаты',
	)
	const absenceRecords = allAbsenceRecords.filter(
		record => record.employeeId === employee.id && record.type !== 'extra-lesson',
	)
	const otherEmployees = allEmployees
		.filter(item => item.id !== employee.id)
		.map(item => ({ id: item.id, fullName: item.fullName }))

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
	const absenceDeductionThisMonth = sumDeductionInMonth(
		allAbsenceRecords,
		employee.id,
		monthKey,
	)
	const substituteBonusThisMonth = sumSubstituteBonusInMonth(
		allAbsenceRecords,
		employee.id,
		monthKey,
	)
	const extraLessonsThisMonth = sumExtraLessonsInMonth(
		allAbsenceRecords,
		employee.id,
		monthKey,
	)
	/**
	 * Оклад/авансы считаем для всех ролей — раньше это гейтилось !isMentorOrSupport,
	 * из-за чего у ментора/саппорта на карточке вообще не было ни истории оклада,
	 * ни авансов (только «Группы»), хотя сами авансы им прекрасно фиксировались.
	 */
	const finance = calcEmployeeFinanceSummary(employee, monthKey, {
		absenceDeductionThisMonth,
		substituteBonusThisMonth,
		extraLessonsThisMonth,
	})

	/**
	 * Статус выплаты за месяц — не отдельный флаг, а факт из затрат компании
	 * (категория «Зарплаты», записи на этого сотрудника с датой в текущем месяце).
	 * Актуально только для окладных типов (lesson/workday) — у сдельных нет
	 * фиксированного «сколько положено», сравнивать не с чем.
	 */
	const salaryPaymentsThisMonth = salaryPayments.filter(
		item => item.date.slice(0, 7) === monthKey,
	)
	const paidThisMonthSum = salaryPaymentsThisMonth.reduce(
		(sum, item) => sum + item.amount,
		0,
	)
	const remainingThisMonth = Math.max(0, finance.amountToPay - paidThisMonthSum)
	const isFixedSalaryType = employee.salaryType !== 'piece'
	/** Показываем блоки «выплачено частично» + «следующая ЗП» только когда есть реальный остаток. */
	const isPartiallyPaidThisMonth =
		isFixedSalaryType && paidThisMonthSum > 0 && remainingThisMonth > 0
	const nextMonthLabel = formatMonthLabel(nextMonthKey(monthKey))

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
	let weeklyLessonsCount = 0

	if (isMentorOrSupport) {
		const today = todayValue()
		const [groups, lessons] = await Promise.all([getGroups(), getLessons()])
		const myGroups = groups.filter(
			group =>
				group.mentor.id === employee.id || group.support.id === employee.id,
		)
		weeklyLessonsCount = myGroups.reduce(
			(sum, group) => sum + group.schedule.days.length,
			0,
		)
		assignedGroups = myGroups.map(group => {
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
				<div className={styles.heroSalaryGroup}>
					<div className={styles.heroSalary}>
						<span className={styles.heroSalaryLabel}>
							{employee.salaryType === 'piece'
								? 'Сдельно всего'
								: `Плановая ЗП · ${monthLabel}`}
						</span>
						<strong className={styles.heroSalaryValue}>
							{formatEmployeeSalary(
								employee.salaryType === 'piece'
									? finance.pieceWorkTotal
									: finance.amountToPay,
							)}
						</strong>
					</div>

					{isPartiallyPaidThisMonth ? (
						<>
							<div className={styles.heroSalary}>
								<span className={styles.heroSalaryLabel}>
									Выплачено частично · {monthLabel}
								</span>
								<strong
									className={`${styles.heroSalaryValue} ${styles.heroSalaryPartial}`}
								>
									{formatEmployeeSalary(paidThisMonthSum)}
								</strong>
							</div>
							<div className={styles.heroSalary}>
								<span className={styles.heroSalaryLabel}>
									Следующая ЗП · {nextMonthLabel}
								</span>
								<strong className={styles.heroSalaryValue}>
									{formatEmployeeSalary(employee.salary)}
								</strong>
							</div>
						</>
					) : null}
				</div>
			</header>

			{employee.status === 'active' ? (
				<div className={styles.editRow}>
					<EmployeeEditPanel
						employee={employee}
						positions={positions}
						employeeSections={employeeSections}
						weeklyLessonsCount={weeklyLessonsCount}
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
				salaryType={employee.salaryType}
				salary={employee.salary}
				advances={employee.advances}
				advancesTotal={finance.advancesTotal}
				advancesThisMonth={finance.advancesThisMonth}
				pieceWorkPayments={employee.pieceWorkPayments}
				pieceWorkTotal={finance.pieceWorkTotal}
				pieceWorkThisMonth={finance.pieceWorkThisMonth}
				absenceDeductionThisMonth={finance.absenceDeductionThisMonth}
				extraLessonsThisMonth={finance.extraLessonsThisMonth}
				bonusesThisMonth={finance.bonusesThisMonth}
				monthFulfilledPlans={finance.monthFulfilledPlans}
				monthLabel={monthLabel}
			/>

			{employee.status === 'active' && employee.salaryType !== 'piece' ? (
				<EmployeeAbsenceBlock
					employeeId={employee.id}
					records={absenceRecords}
					otherEmployees={otherEmployees}
				/>
			) : null}

			{!isMentorOrSupport ? (
				<EmployeePlansBlock
					employeeId={employee.id}
					plans={employee.plans}
					students={activeStudentOptions}
					leaveReasons={studentLeaveReasons}
				/>
			) : null}

			<EmployeeSalaryPaymentsBlock payments={salaryPayments} />
		</section>
	)
}
