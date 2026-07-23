import {
	buildEmployeeSelectOptions,
	getEmployees,
} from '@/entities/employee'
import { getGroups } from '@/entities/group'
import { GroupsPageClient } from './GroupsPageClient'

export default async function ManagerGroupsPage() {
	const [groups, employees] = await Promise.all([
		getGroups(),
		getEmployees({ status: 'active' }),
	])

	return (
		<GroupsPageClient
			initialGroups={groups}
			mentorOptions={buildEmployeeSelectOptions(employees, 'mentor')}
			supportOptions={buildEmployeeSelectOptions(employees, 'support')}
		/>
	)
}
