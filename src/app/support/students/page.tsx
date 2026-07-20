/** Список студентов своих групп для кабинета саппорта. */

import Link from 'next/link'
import { getGroups } from '@/entities/group'
import { getStudents, StudentCard } from '@/entities/student'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

export default async function SupportStudentsPage() {
	const [students, groups] = await Promise.all([getStudents(), getGroups()])

	const myGroupIds = new Set(
		groups
			.filter(group => group.support.id === CURRENT_SUPPORT_ID)
			.map(group => group.id),
	)

	const myStudents = students.filter(student => myGroupIds.has(student.groupId))
	const groupById = new Map(groups.map(group => [group.id, group.name]))

	return (
		<section>
			<header className={styles.header}>
				<div className={styles.headerText}>
					<h1 className={styles.title}>Студенты</h1>
					<p className={styles.summary}>
						{myStudents.length === 0
							? 'Нет студентов в ваших группах'
							: `${myStudents.length} в ваших группах`}
					</p>
				</div>
			</header>

			{myStudents.length === 0 ? (
				<p className={styles.empty}>Нет студентов</p>
			) : (
				<ul className={styles.list}>
					{myStudents.map(student => (
						<li key={student.id}>
							<Link
								href={`/support/students/${student.id}`}
								className={styles.cardLink}
							>
								<StudentCard
									student={student}
									groupName={groupById.get(student.groupId)}
								/>
							</Link>
						</li>
					))}
				</ul>
			)}
		</section>
	)
}
