/** Список уроков своей группы для кабинета студента. */

import {
	getHomeworksByGroupId,
	type HomeworkSubmissionStatus,
} from '@/entities/homework'
import {
	calcStudentAttendanceModes,
	calcStudentAttendancePercent,
	getLessonsByGroupId,
	type LessonCardHomeworkStatus,
} from '@/entities/lesson'
import { getStudentById } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import {
	StudentLessonsClient,
	type LessonListItem,
} from './StudentLessonsClient'
import styles from './page.module.scss'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatShortDate(value: string): string {
	const [, month, day] = value.split('-')
	return `${day}.${month}`
}

function toCardHomeworkStatus(
	status: HomeworkSubmissionStatus | undefined,
): LessonCardHomeworkStatus | null {
	if (!status) return null
	return status
}

function toFilterKey(
	status: LessonCardHomeworkStatus | null,
	dueAt: string | null,
	today: string,
): LessonListItem['filterKey'] {
	if (!status || !dueAt) return 'none'
	if (status === 'not_submitted') {
		return dueAt < today ? 'overdue' : 'todo'
	}
	if (status === 'returned') return 'returned'
	if (status === 'on_review' || status === 'accepted') return 'done'
	return 'none'
}

export default async function StudentLessonsPage() {
	const user = await getCurrentUser()
	const student = user?.profileId ? await getStudentById(user.profileId) : null

	if (!student) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Студент не найден</p>
			</div>
		)
	}

	const today = todayValue()
	const [lessons, homeworks] = await Promise.all([
		getLessonsByGroupId(student.groupId),
		getHomeworksByGroupId(student.groupId),
	])

	const homeworkByLessonId = new Map<
		string,
		{ dueAt: string; status: LessonCardHomeworkStatus }
	>()

	for (const homework of homeworks) {
		if (!homework.lessonId) continue

		const submission = homework.submissions.find(
			item => item.studentId === student.id,
		)

		homeworkByLessonId.set(homework.lessonId, {
			dueAt: homework.dueAt,
			status: toCardHomeworkStatus(submission?.status) ?? 'not_submitted',
		})
	}

	// Сначала по дате курса: 1-й урок = самый ранний.
	const chronologicalLessons = [...lessons].sort((a, b) => {
		if (a.date === b.date) {
			return a.timeStart.localeCompare(b.timeStart)
		}
		return a.date.localeCompare(b.date)
	})

	const lessonNumberById = new Map(
		chronologicalLessons.map((lesson, index) => [lesson.id, index + 1]),
	)

	// В списке сверху свежие: новый урок над старыми.
	const displayLessons = [...chronologicalLessons].reverse()

	const items: LessonListItem[] = displayLessons.map(lesson => {
		const homework = homeworkByLessonId.get(lesson.id) ?? null
		const homeworkDueAt = homework?.dueAt ?? null
		const homeworkStatus = homework?.status ?? null

		return {
			lesson,
			number: lessonNumberById.get(lesson.id) ?? 0,
			homeworkDueAt,
			homeworkStatus,
			filterKey: toFilterKey(homeworkStatus, homeworkDueAt, today),
		}
	})

	const pastLessons = chronologicalLessons.filter(lesson => lesson.date <= today)
	const upcomingCount = chronologicalLessons.length - pastLessons.length
	const modes = calcStudentAttendanceModes(student.id, lessons)
	const attendancePercent = calcStudentAttendancePercent(student.id, lessons)
	const presentCount = modes.online + modes.offline

	let todoCount = 0
	let overdueCount = 0
	let returnedCount = 0
	let reviewCount = 0
	let acceptedCount = 0

	for (const item of homeworkByLessonId.values()) {
		if (item.status === 'not_submitted') {
			if (item.dueAt < today) overdueCount += 1
			else todoCount += 1
		} else if (item.status === 'returned') {
			returnedCount += 1
		} else if (item.status === 'on_review') {
			reviewCount += 1
		} else if (item.status === 'accepted') {
			acceptedCount += 1
		}
	}

	const openDeadlines = [...homeworkByLessonId.values()]
		.filter(
			item =>
				item.status === 'not_submitted' || item.status === 'returned',
		)
		.map(item => item.dueAt)
		.sort()
	const nearestDeadline = openDeadlines[0] ?? null

	const trendSource = pastLessons.slice(-12)
	const attendanceTrendLabels = trendSource.map(lesson =>
		formatShortDate(lesson.date),
	)
	const attendanceTrendValues = trendSource.map(lesson => {
		const record = lesson.attendance.find(item => item.studentId === student.id)
		return record?.status === 'present' ? 1 : 0
	})

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<div>
					<p className={styles.eyebrow}>Обучение / Уроки</p>
					<h1 className={styles.title}>Уроки</h1>
					<p className={styles.subtitle}>
						Один урок: материалы и ДЗ в одном месте
					</p>
				</div>
			</header>

			<StudentLessonsClient
				studentId={student.id}
				today={today}
				items={items}
				todoCount={todoCount}
				overdueCount={overdueCount}
				returnedCount={returnedCount}
				reviewCount={reviewCount}
				acceptedCount={acceptedCount}
				homeworkTotal={homeworkByLessonId.size}
				attendancePercent={attendancePercent}
				presentCount={presentCount}
				pastCount={pastLessons.length}
				upcomingCount={upcomingCount}
				attendanceTrendLabels={attendanceTrendLabels}
				attendanceTrendValues={attendanceTrendValues}
				nearestDeadline={nearestDeadline}
			/>
		</div>
	)
}
