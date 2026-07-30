'use client'

/** Выбор даты + таблица посещаемости студентов группы. */

import { useState } from 'react'
import type { GroupMember } from '@/entities/group'
import type { LessonAttendance, LessonFull } from '@/entities/lesson'
import { DateField } from '@/shared/ui/DateField'
import { AttendanceMarkClient } from './AttendanceMarkClient'
import styles from './page.module.scss'

type GroupAttendanceClientProps = {
	groupId: string
	students: GroupMember[]
	lessons: LessonFull[]
	initialDate: string
}

function buildAttendance(
	students: GroupMember[],
	lesson: LessonFull | undefined,
): LessonAttendance[] {
	const byStudent = new Map(
		(lesson?.attendance ?? []).map(item => [item.studentId, item]),
	)

	return students.map(student => {
		const existing = byStudent.get(student.id)

		if (existing) {
			return existing
		}

		return {
			studentId: student.id,
			studentName: student.name,
			status: 'absent',
			mode: 'offline',
		}
	})
}

export function GroupAttendanceClient({
	groupId,
	students,
	lessons,
	initialDate,
}: GroupAttendanceClientProps) {
	const [date, setDate] = useState(initialDate)
	const lesson = lessons.find(item => item.date === date)
	const attendance = buildAttendance(students, lesson)

	return (
		<div className={styles.layout}>
			<div className={styles.toolbar}>
				<div className={styles.dateBlock}>
					<DateField
						label='Дата урока'
						name='attendance-date'
						value={date}
						onChange={setDate}
					/>
				</div>
				{lesson ? (
					<p className={styles.lessonMeta}>
						Время урока
						<span className={styles.lessonMetaValue}>
							{' '}
							· {lesson.timeStart}–{lesson.timeEnd}
						</span>
					</p>
				) : null}
			</div>

			{!lesson ? (
				<p className={styles.emptyLesson}>Нет урока на {date}</p>
			) : (
				<AttendanceMarkClient
					key={lesson.id}
					lessonId={lesson.id}
					groupId={groupId}
					initialAttendance={attendance}
				/>
			)}
		</div>
	)
}
