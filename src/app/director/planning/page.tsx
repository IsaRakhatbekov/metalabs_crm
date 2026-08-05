/** Планирование: перекинуть/поменять местами ментора-саппорта, план аудиторий под новую группу. */

import { getClassrooms } from '@/entities/classroom'
import { getEmployees } from '@/entities/employee'
import { getGroups } from '@/entities/group'
import { PlanningBoard } from './PlanningBoard'

export default async function DirectorPlanningPage() {
	const [groups, mentors, supports, classrooms] = await Promise.all([
		getGroups(),
		getEmployees({ role: 'mentor', status: 'active' }),
		getEmployees({ role: 'support', status: 'active' }),
		getClassrooms(),
	])

	const activeGroups = groups.filter(
		group => group.status === 'active' || group.status === 'planned',
	)

	return (
		<PlanningBoard
			groups={activeGroups}
			mentors={mentors}
			supports={supports}
			classrooms={classrooms}
		/>
	)
}
