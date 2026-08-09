/** Сотрудники менеджера: кто в какой группе. */

import {
	buildEmployeePairs,
	EmployeesTable,
	getEmployees,
	type EmployeeFull,
} from '@/entities/employee'
import { getGroups } from '@/entities/group'
import { calcGroupCourseProgress, getLessons } from '@/entities/lesson'
import styles from './page.module.scss'

export default async function ManagerEmployeesPage() {
	const [employees, groups, lessons] = await Promise.all([
		getEmployees(),
		getGroups(),
		getLessons(),
	])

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

			<EmployeesTable
				pairs={pairs}
				groupBasePath='/manager/groups'
				showSalary={false}
			/>
		</section>
	)
}
