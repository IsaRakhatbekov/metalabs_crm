/** Список своих групп для кабинета саппорта. */

import Link from 'next/link'
import { getGroups, GroupCard, sortGroupsArchivedLast } from '@/entities/group'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function SupportGroupsPage() {
	const user = await getCurrentUser()
	const groups = await getGroups()
	const myGroups = sortGroupsArchivedLast(
		groups.filter(group => group.support.id === user?.profileId),
	)

	return (
		<div>
			<header className={styles.header}>
				<h1 className={styles.title}>Группы</h1>
				<span className={styles.count}>{myGroups.length}</span>
			</header>

			{myGroups.length === 0 ? (
				<p className={styles.empty}>Нет назначенных групп</p>
			) : (
				<div className={styles.list}>
					{myGroups.map(group => (
						<Link
							key={group.id}
							href={`/support/groups/${group.id}`}
							className={styles.cardLink}
						>
							<GroupCard group={group} />
						</Link>
					))}
				</div>
			)}
		</div>
	)
}
