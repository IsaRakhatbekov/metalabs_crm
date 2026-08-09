/** Список своих групп для кабинета ментора. */

import Link from 'next/link'
import { getGroups, GroupCard, sortGroupsArchivedLast } from '@/entities/group'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

export default async function MentorGroupsPage() {
	const user = await getCurrentUser()
	const groups = await getGroups()
	const myGroups = sortGroupsArchivedLast(
		groups.filter(group => group.mentor.id === user?.profileId),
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
							href={`/mentor/groups/${group.id}`}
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
