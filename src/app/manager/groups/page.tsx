import { getGroups } from '@/entities/group'
import { GroupsPageClient } from './GroupsPageClient'

export default async function ManagerGroupsPage() {
	const groups = await getGroups()

	return <GroupsPageClient initialGroups={groups} />
}
