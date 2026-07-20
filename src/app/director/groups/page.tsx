/** Список всех групп для кабинета директора: счётчик и карточки. */

import Link from 'next/link'
import { getGroups, GroupCard } from '@/entities/group'
import styles from './page.module.scss'

export default async function DirectorGroupsPage() {
	const groups = await getGroups()

	return (
		<div>
			<header className={styles.header}>
				<h1 className={styles.title}>Группы</h1>
				<span className={styles.count}>{groups.length}</span>
			</header>

			{groups.length === 0 ? (
				<p className={styles.empty}>Нет групп</p>
			) : (
				<div className={styles.list}>
					{groups.map(group => (
						<Link
							key={group.id}
							href={`/director/groups/${group.id}`}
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
