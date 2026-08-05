/** Посещаемость группы: выбор даты и отметка студентов. */

import { notFound } from 'next/navigation'
import { getGroupById } from '@/entities/group'
import { getLessonsByGroupId, type LessonFull } from '@/entities/lesson'
import { getCurrentUser } from '@/features/auth'
import { BackLink } from '@/shared/ui/BackLink'
import { GroupAttendanceClient } from './GroupAttendanceClient'
import styles from './page.module.scss'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

/** Дата с уроком: запрошенная / сегодня, иначе ближайший прошлый, иначе ближайший будущий. */
function resolveInitialDate(
	lessons: LessonFull[],
	preferredDate: string,
): string {
	if (lessons.some(lesson => lesson.date === preferredDate)) {
		return preferredDate
	}

	const past = lessons
		.filter(lesson => lesson.date < preferredDate)
		.sort((a, b) => a.date.localeCompare(b.date))
		.at(-1)

	if (past) {
		return past.date
	}

	const future = lessons
		.filter(lesson => lesson.date > preferredDate)
		.sort((a, b) => a.date.localeCompare(b.date))[0]

	return future?.date ?? preferredDate
}

type SupportGroupAttendancePageProps = {
	params: Promise<{ groupId: string }>
	searchParams: Promise<{ date?: string }>
}

export default async function SupportGroupAttendancePage({
	params,
	searchParams,
}: SupportGroupAttendancePageProps) {
	const { groupId } = await params
	const { date: dateParam } = await searchParams
	const user = await getCurrentUser()
	const group = await getGroupById(groupId)

	if (!group || !user?.profileId || group.support.id !== user.profileId) {
		notFound()
	}

	const lessons = await getLessonsByGroupId(group.id)
	const today = todayValue()
	const preferredDate =
		dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today
	const initialDate = resolveInitialDate(lessons, preferredDate)

	return (
		<div className={styles.page}>
			<BackLink href='/support/attendance'>К списку групп</BackLink>

			<header className={styles.header}>
				<h1 className={styles.title}>{group.name}</h1>
			</header>

			<GroupAttendanceClient
				groupId={group.id}
				students={group.students.filter(student => student.status === 'active')}
				lessons={lessons}
				initialDate={initialDate}
			/>
		</div>
	)
}
