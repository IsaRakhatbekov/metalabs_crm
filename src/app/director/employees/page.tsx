/** Сотрудники директора: общий список + пары по группам. */

import {
	buildEmployeeDirectoryRows,
	buildEmployeePairs,
	getEmployees,
	type EmployeeFull,
} from '@/entities/employee'
import { getEmployeeSections } from '@/entities/employee-section'
import { getGroups } from '@/entities/group'
import { getLeaveReasons } from '@/entities/leave-reason'
import { calcGroupCourseProgress, getLessons } from '@/entities/lesson'
import { getPositions } from '@/entities/position'
import { DirectorEmployeesBoard } from './DirectorEmployeesBoard'
import styles from './page.module.scss'

export default async function DirectorEmployeesPage() {
	const [employees, groups, lessons, positions, leaveReasons, employeeSections] =
		await Promise.all([
			getEmployees({ status: 'active' }),
			getGroups(),
			getLessons(),
			getPositions(),
			getLeaveReasons({ targetType: 'employee' }),
			getEmployeeSections(),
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

	const positionNameById = new Map(
		positions.map(position => [position.id, position.name]),
	)

	const pairs = buildEmployeePairs(groups, employeesById, progressByGroupId)
	const directoryRows = buildEmployeeDirectoryRows(
		employees,
		groups,
		positionNameById,
	)

	return (
		<section className={styles.page}>
			<DirectorEmployeesBoard
				directoryRows={directoryRows}
				pairs={pairs}
				positions={positions}
				leaveReasons={leaveReasons}
				employeeSections={employeeSections}
				groupBasePath='/director/groups'
			/>
		</section>
	)
}
