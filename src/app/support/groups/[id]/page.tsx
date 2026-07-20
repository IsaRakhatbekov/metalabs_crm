/** Деталка своей группы для кабинета саппорта. */

import { notFound } from 'next/navigation'
import { getGroupById, type GroupStatus } from '@/entities/group'
import { getHomeworksByGroupId } from '@/entities/homework'
import {
	calcGroupCourseProgress,
	getLessonsByGroupId,
} from '@/entities/lesson'
import { getStudents } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { GroupLessonsClient } from './GroupLessonsClient'
import { GroupStudentsBlock } from './GroupStudentsBlock'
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

function formatDisplayDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function parseScheduleTime(time: string): { start: string; end: string } {
	const [start = '', end = ''] = time.split('-')
	return { start: start.trim(), end: end.trim() }
}

type SupportGroupDetailsPageProps = {
	params: Promise<{ id: string }>
}

export default async function SupportGroupDetailsPage({
	params,
}: SupportGroupDetailsPageProps) {
	const { id } = await params
	const group = await getGroupById(id)

	if (!group || group.support.id !== CURRENT_SUPPORT_ID) {
		notFound()
	}

	const [students, lessons, homeworks] = await Promise.all([
		getStudents(group.id),
		getLessonsByGroupId(group.id),
		getHomeworksByGroupId(group.id),
	])

	const courseProgress = calcGroupCourseProgress(
		group.plannedLessonsCount,
		lessons,
	)

	const scheduleDays = group.schedule.days
		.map(day => DAY_LABEL[day] ?? day)
		.join(', ')

	const { start: defaultTimeStart, end: defaultTimeEnd } = parseScheduleTime(
		group.schedule.time,
	)

	const onReviewByLessonId: Record<string, number> = {}
	for (const homework of homeworks) {
		if (!homework.lessonId) continue
		const count = homework.submissions.filter(
			item => item.status === 'on_review',
		).length
		if (count < 1) continue
		onReviewByLessonId[homework.lessonId] =
			(onReviewByLessonId[homework.lessonId] ?? 0) + count
	}

	return (
		<section className={styles.section}>
			<BackLink href='/support/groups'>К списку групп</BackLink>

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

			<GroupLessonsClient
				groupId={group.id}
				defaultTimeStart={defaultTimeStart}
				defaultTimeEnd={defaultTimeEnd}
				initialLessons={lessons}
				onReviewByLessonId={onReviewByLessonId}
			/>

			<GroupStudentsBlock groupName={group.name} students={students} />
		</section>
	)
}
