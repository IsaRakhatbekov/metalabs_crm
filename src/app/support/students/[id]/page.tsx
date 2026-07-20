/** Профиль студента своей группы для кабинета саппорта (только просмотр). */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getGroupById } from '@/entities/group'
import {
	calcGroupCourseProgress,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudentById, type StudentStatus } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

const STATUS_LABEL: Record<StudentStatus, string> = {
	active: 'Активен',
	completed: 'Завершил курс',
	expelled: 'Отчислен',
}

function getInitials(fullName: string) {
	return fullName
		.split(' ')
		.slice(0, 2)
		.map(part => part[0])
		.join('')
		.toUpperCase()
}

type SupportStudentDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function SupportStudentDetailsPage({
	params,
}: SupportStudentDetailsPageProps) {
	const { id } = await params
	const student = await getStudentById(id)

	if (!student) {
		notFound()
	}

	const group = await getGroupById(student.groupId)

	if (!group || group.support.id !== CURRENT_SUPPORT_ID) {
		notFound()
	}

	const groupLessons = await getLessonsByGroupId(student.groupId)
	const courseProgress = calcGroupCourseProgress(
		group.plannedLessonsCount,
		groupLessons,
	)
	const attendancePercent = calcStudentAttendancePercent(
		student.id,
		groupLessons,
	)

	return (
		<section className={styles.section}>
			<BackLink href='/support/students'>К списку студентов</BackLink>

			<div className={styles.profile}>
				<header className={styles.header}>
					<span className={styles.avatar} aria-hidden>
						{getInitials(student.fullName)}
					</span>
					<div className={styles.headerText}>
						<h1 className={styles.title}>{student.fullName}</h1>
						<p className={styles.status}>{STATUS_LABEL[student.status]}</p>
					</div>
				</header>

				<div className={styles.card}>
					<h2 className={styles.cardTitle}>Контакты</h2>
					<p>
						<span className={styles.label}>Телефон</span>
						{student.phone}
					</p>
					<p>
						<span className={styles.label}>Gmail</span>
						{student.gmail}
					</p>
					<p>
						<span className={styles.label}>Логин</span>
						{student.login}
					</p>
				</div>

				<div className={styles.card}>
					<h2 className={styles.cardTitle}>Родители</h2>
					<p>
						<span className={styles.label}>Имя</span>
						{student.parentContacts.name}
					</p>
					<p>
						<span className={styles.label}>Телефон</span>
						{student.parentContacts.phone}
					</p>
				</div>

				<div className={styles.card}>
					<h2 className={styles.cardTitle}>Группа</h2>
					<Link
						href={`/support/groups/${student.groupId}`}
						className={styles.groupLink}
					>
						{group.name}
					</Link>
				</div>

				<div className={styles.card}>
					<h2 className={styles.cardTitle}>Прогресс</h2>
					<div className={styles.progressList}>
						<ProgressBar value={courseProgress} label='Прогресс курса' />
						<ProgressBar value={attendancePercent} label='Посещаемость' />
					</div>
				</div>
			</div>
		</section>
	)
}
