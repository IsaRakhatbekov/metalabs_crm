/** Деталка группы для директора: просмотр данных, прогресс и студенты. */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getGroupById, type GroupStatus } from '@/entities/group'
import {
	calcGroupCourseProgress,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudents, StudentCard } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import styles from './page.module.scss'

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

function formatDisplayDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

type DirectorGroupDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function DirectorGroupDetailsPage({
	params,
}: DirectorGroupDetailsPageProps) {
	const { id } = await params
	const group = await getGroupById(id)

	if (!group) {
		notFound()
	}

	const [students, lessons] = await Promise.all([
		getStudents(group.id),
		getLessonsByGroupId(group.id),
	])

	const courseProgress = calcGroupCourseProgress(
		group.plannedLessonsCount,
		lessons,
	)

	const scheduleDays = group.schedule.days
		.map(day => DAY_LABEL[day] ?? day)
		.join(', ')

	return (
		<section className={styles.section}>
			<BackLink href='/director/groups'>К списку групп</BackLink>

			<div className={styles.infoCard}>
				<h1>{group.name}</h1>
				<div className={styles.codeRow}>
					<div>
						<p className={styles.codeLabel}>Код группы</p>
						<p className={styles.codeValue}>{group.code}</p>
					</div>
				</div>
				<p>Статус: {STATUS_LABEL[group.status]}</p>
				<p>
					Даты: {formatDisplayDate(group.dates.start)} —{' '}
					{formatDisplayDate(group.dates.end)}
				</p>
				<p>
					Расписание: {scheduleDays} · {group.schedule.time}
				</p>
				<p>Уроков за курс: {group.plannedLessonsCount}</p>
				<p>Ментор: {group.mentor.name}</p>
				<p>Саппорт: {group.support.name}</p>
				<div className={styles.progressWrap}>
					<ProgressBar value={courseProgress} label='Прогресс курса' />
				</div>
			</div>

			<div className={styles.studentsBlock}>
				<div className={styles.studentsHeader}>
					<h2 className={styles.studentsTitle}>Студенты</h2>
					<span className={styles.studentsCount}>{students.length}</span>
				</div>

				{students.length === 0 ? (
					<p className={styles.empty}>Нет студентов</p>
				) : (
					<ul className={styles.studentsList}>
						{students.map(student => (
							<li key={student.id}>
								<Link
									href={`/director/students/${student.id}`}
									className={styles.cardLink}
								>
									<StudentCard student={student} groupName={group.name} />
								</Link>
							</li>
						))}
					</ul>
				)}
			</div>
		</section>
	)
}
