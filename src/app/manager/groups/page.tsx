import {
	buildEmployeeSelectOptions,
	getEmployees,
} from '@/entities/employee'
import { getClassrooms } from '@/entities/classroom'
import { getGroups } from '@/entities/group'
import { GroupsPageClient } from './GroupsPageClient'

export default async function ManagerGroupsPage() {
	const [groups, employees, classrooms] = await Promise.all([
		getGroups(),
		getEmployees({ status: 'active' }),
		getClassrooms(),
	])

	return (
		<GroupsPageClient
			initialGroups={groups}
			mentorOptions={buildEmployeeSelectOptions(employees, 'mentor')}
			supportOptions={buildEmployeeSelectOptions(employees, 'support')}
			classrooms={classrooms}
		/>
	)
}
