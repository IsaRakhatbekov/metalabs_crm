/** Список своих групп для кабинета саппорта. */

import Link from 'next/link'
import { getGroups, GroupCard } from '@/entities/group'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

export default async function SupportGroupsPage() {
	const groups = await getGroups()
	const myGroups = groups.filter(group => group.support.id === CURRENT_SUPPORT_ID)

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
