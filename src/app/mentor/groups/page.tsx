/** Список своих групп для кабинета ментора. */

import Link from 'next/link'
import { getGroups, GroupCard } from '@/entities/group'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный ментор из моков. */
const CURRENT_MENTOR_ID = 'user-m1'

export default async function MentorGroupsPage() {
	const groups = await getGroups()
	const myGroups = groups.filter(group => group.mentor.id === CURRENT_MENTOR_ID)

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
