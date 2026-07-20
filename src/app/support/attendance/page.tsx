/** Все группы саппорта — вход в отметку посещаемости за любую дату. */

import Link from 'next/link'
import { getGroups, type GroupStatus } from '@/entities/group'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

const STATUS_LABEL: Record<GroupStatus, string> = {
	planned: 'Запланирована',
	active: 'Активна',
	completed: 'Завершена',
	archived: 'Архив',
}

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

export default async function SupportAttendancePage() {
	const myGroups = await getGroups({ supportId: CURRENT_SUPPORT_ID })

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Посещаемость</h1>
			</header>

			{myGroups.length === 0 ? (
				<p className={styles.empty}>Нет назначенных групп</p>
			) : (
				<ul className={styles.list}>
					{myGroups.map(group => {
						const scheduleDays = group.schedule.days
							.map(day => DAY_LABEL[day] ?? day)
							.join(', ')

						return (
							<li key={group.id}>
								<Link
									href={`/support/attendance/${group.id}`}
									className={styles.cardLink}
								>
									<article className={styles.card}>
										<p className={styles.time}>
											{STATUS_LABEL[group.status]}
										</p>
										<h2 className={styles.groupName}>{group.name}</h2>
										<p className={styles.topic}>
											{scheduleDays} · {group.schedule.time}
										</p>
										<p className={styles.meta}>
											{group.students.length} студентов
										</p>
									</article>
								</Link>
							</li>
						)
					})}
				</ul>
			)}
		</div>
	)
}
