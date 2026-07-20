/** Сотрудники директора: менторы и саппорты с группами и прогрессом. */

import type { EmployeeGroupInfo } from '@/entities/employee'
import { EmployeeCard, getEmployees } from '@/entities/employee'
import type { GroupFull } from '@/entities/group'
import { getGroups } from '@/entities/group'
import {
	calcGroupCourseProgress,
	getLessons,
	type LessonFull,
} from '@/entities/lesson'
import styles from './page.module.scss'

function toEmployeeGroupInfo(
	group: GroupFull,
	lessons: LessonFull[],
): EmployeeGroupInfo {
	const groupLessons = lessons.filter(lesson => lesson.groupId === group.id)

	return {
		id: group.id,
		name: group.name,
		time: group.schedule.time,
		status: group.status,
		progress: calcGroupCourseProgress(group.plannedLessonsCount, groupLessons),
	}
}

export default async function DirectorEmployeesPage() {
	const [employees, groups, lessons] = await Promise.all([
		getEmployees(),
		getGroups(),
		getLessons(),
	])

	const mentors = employees.filter(employee => employee.role === 'mentor')
	const supports = employees.filter(employee => employee.role === 'support')

	const groupsByEmployeeId = new Map<string, EmployeeGroupInfo[]>()

	for (const group of groups) {
		const info = toEmployeeGroupInfo(group, lessons)

		for (const member of [group.mentor, group.support]) {
			if (member.id === 'unassigned') continue

			const current = groupsByEmployeeId.get(member.id) ?? []
			current.push(info)
			groupsByEmployeeId.set(member.id, current)
		}
	}

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Сотрудники</h1>
				<p className={styles.summary}>
					{mentors.length} менторов · {supports.length} саппортов
				</p>
			</header>

			<div className={styles.columns}>
				<section className={styles.column} aria-labelledby='mentors-heading'>
					<h2 id='mentors-heading' className={styles.columnTitle}>
						Менторы
					</h2>
					{mentors.length === 0 ? (
						<p className={styles.empty}>Нет менторов</p>
					) : (
						<ul className={styles.list}>
							{mentors.map(employee => (
								<li key={employee.id}>
									<EmployeeCard
										employee={employee}
										groups={groupsByEmployeeId.get(employee.id)}
									/>
								</li>
							))}
						</ul>
					)}
				</section>

				<section className={styles.column} aria-labelledby='supports-heading'>
					<h2 id='supports-heading' className={styles.columnTitle}>
						Саппорты
					</h2>
					{supports.length === 0 ? (
						<p className={styles.empty}>Нет саппортов</p>
					) : (
						<ul className={styles.list}>
							{supports.map(employee => (
								<li key={employee.id}>
									<EmployeeCard
										employee={employee}
										groups={groupsByEmployeeId.get(employee.id)}
									/>
								</li>
							))}
						</ul>
					)}
				</section>
			</div>
		</section>
	)
}
