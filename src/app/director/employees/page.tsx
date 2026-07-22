/** Сотрудники директора: кто в какой группе и когда. */

import {
	buildEmployeePairs,
	EmployeesTable,
	getEmployees,
	type EmployeeFull,
} from '@/entities/employee'
import { getGroups } from '@/entities/group'
import { calcGroupCourseProgress, getLessons } from '@/entities/lesson'
import styles from './page.module.scss'

export default async function DirectorEmployeesPage() {
	const [employees, groups, lessons] = await Promise.all([
		getEmployees(),
		getGroups(),
		getLessons(),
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
