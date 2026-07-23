/** Сотрудники директора: заявки + кто в какой группе. */

import {
	buildEmployeePairs,
	EmployeesTable,
	getEmployees,
	type EmployeeFull,
} from '@/entities/employee'
import { getGroups } from '@/entities/group'
import { calcGroupCourseProgress, getLessons } from '@/entities/lesson'
import { getStaffApplications } from '@/entities/staff-application'
import { StaffApplicationsPanel } from '@/features/auth'
import styles from './page.module.scss'

export default async function DirectorEmployeesPage() {
	const [employees, groups, lessons, applications] = await Promise.all([
		getEmployees(),
		getGroups(),
		getLessons(),
		getStaffApplications('pending'),
	])

	const mentors = employees.filter(employee => employee.role === 'mentor')
	const supports = employees.filter(employee => employee.role === 'support')
	const employeesById = new Map<string, EmployeeFull>(
		employees.map(employee => [employee.id, employee]),
	)

	const progressByGroupId = new Map(
		groups.map(group => {
			const groupLessons = lessons.filter(lesson => lesson.groupId === group.id)
			return [
				group.id,
				calcGroupCourseProgress(group.plannedLessonsCount, groupLessons),
			] as const
		}),
	)

	const pairs = buildEmployeePairs(groups, employeesById, progressByGroupId)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Сотрудники</h1>
			</header>

			<section className={styles.applications}>
				<h2 className={styles.sectionTitle}>Заявки</h2>
				<StaffApplicationsPanel applications={applications} />
			</section>

			<div className={styles.summaryGrid}>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Менторов</span>
					<span className={styles.summaryValue}>{mentors.length}</span>
				</div>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Саппортов</span>
					<span className={styles.summaryValue}>{supports.length}</span>
				</div>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Групп</span>
					<span className={styles.summaryValue}>{groups.length}</span>
				</div>
			</div>

			<EmployeesTable pairs={pairs} groupBasePath='/director/groups' />
		</section>
	)
}
