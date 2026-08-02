/** Строка урока: тема, дедлайн ДЗ, статус сдачи (подсветка), посещаемость. */

import { DeadlineIcon } from '@/shared/ui/icons'
import type { AttendanceMode, AttendanceStatus, LessonFull } from '../model/types'
import styles from './LessonCard.module.scss'

/** Статус ДЗ передаёт страница (срез homework), не хранится в уроке. */
export type LessonCardHomeworkStatus =
	| 'not_submitted'
	| 'on_review'
	| 'returned'
	| 'accepted'

type LessonCardProps = {
	lesson: LessonFull
	/** Если передан — показываем только посещаемость этого студента. */
	studentId?: string
	/** Номер в списке (1, 2, 3…). */
	number?: number
	/** Сегодняшняя дата YYYY-MM-DD. */
	today?: string
	/** Дедлайн ДЗ из homework; null — ДЗ к уроку нет. */
	homeworkDueAt?: string | null
	/** Статус сдачи студента; null — ДЗ к уроку нет. */
	homeworkStatus?: LessonCardHomeworkStatus | null
}

const ATTENDANCE_STATUS_LABEL: Record<AttendanceStatus, string> = {
	present: 'Был',
	absent: 'Пропуск',
}

const ATTENDANCE_MODE_LABEL: Record<AttendanceMode, string> = {
	online: 'Онлайн',
	offline: 'Офлайн',
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function LessonCard({
	lesson,
	studentId,
	number,
	today,
	homeworkDueAt,
	homeworkStatus = null,
}: LessonCardProps) {
	const ownAttendance = studentId
		? (lesson.attendance.find(item => item.studentId === studentId) ?? null)
		: null

	const isUpcoming = today ? lesson.date > today : false
	const isPast = today ? lesson.date <= today : true
	const isOverdue =
		homeworkStatus === 'not_submitted' &&
		Boolean(homeworkDueAt && today && homeworkDueAt < today)

	let attendanceLabel = 'нет'
	if (isUpcoming) {
		attendanceLabel = 'Предстоит'
	} else if (ownAttendance?.status === 'present') {
		attendanceLabel = ATTENDANCE_MODE_LABEL[ownAttendance.mode]
	} else if (ownAttendance?.status === 'absent' || (isPast && studentId)) {
		attendanceLabel = ATTENDANCE_STATUS_LABEL.absent
	}

	let homeworkLabel = 'Нет ДЗ'
	let homeworkClass = styles.hwNone
	let cardTone = styles.toneNone

	if (homeworkStatus === 'not_submitted') {
		homeworkLabel = isOverdue ? 'Просрочено' : 'Сдать'
		homeworkClass = isOverdue ? styles.hwOverdue : styles.hwTodo
		cardTone = isOverdue ? styles.toneOverdue : styles.toneTodo
	} else if (homeworkStatus === 'returned') {
		homeworkLabel = 'Вернули'
		homeworkClass = styles.hwReturned
		cardTone = styles.toneReturned
	} else if (homeworkStatus === 'on_review') {
		homeworkLabel = 'На проверке'
		homeworkClass = styles.hwDone
		cardTone = styles.toneDone
	} else if (homeworkStatus === 'accepted') {
		homeworkLabel = 'Проверено'
		homeworkClass = styles.hwDone
		cardTone = styles.toneDone
	}

	return (
		<article className={[styles.card, cardTone].join(' ')}>
			<div className={styles.identity}>
				<span className={styles.avatar} aria-hidden>
					{number != null ? String(number).padStart(2, '0') : '•'}
				</span>
				<div className={styles.identityText}>
					<h2 className={styles.topic}>{lesson.topic}</h2>
					<p className={styles.attendance}>{attendanceLabel}</p>
				</div>
			</div>

			<div className={styles.cell}>
				<span className={styles.cellLabel}>
					<DeadlineIcon size={12} />
					Дедлайн ДЗ
				</span>
				<span className={styles.cellValue}>
					{homeworkDueAt ? formatRuDate(homeworkDueAt) : 'нет'}
				</span>
			</div>

			<div className={styles.statusWrap}>
				<span className={[styles.status, homeworkClass].join(' ')}>
					{homeworkLabel}
				</span>
			</div>
		</article>
	)
}
