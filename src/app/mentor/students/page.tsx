/** Список студентов своих групп для кабинета ментора. */

import Link from 'next/link'
import { getGroups } from '@/entities/group'
import { getStudents, StudentCard } from '@/entities/student'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный ментор из моков. */
const CURRENT_MENTOR_ID = 'user-m1'

export default async function MentorStudentsPage() {
	const [students, groups] = await Promise.all([getStudents(), getGroups()])

	const myGroupIds = new Set(
		groups
			.filter(group => group.mentor.id === CURRENT_MENTOR_ID)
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
								href={`/mentor/students/${student.id}`}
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
