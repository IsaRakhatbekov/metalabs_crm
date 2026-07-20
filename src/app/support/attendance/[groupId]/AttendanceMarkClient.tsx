'use client'

/** Таблица отметки: ФИО · присутствовал · отсутствовал · был онлайн. */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	updateLessonAttendanceAction,
	type LessonAttendance,
} from '@/entities/lesson'
import { Button } from '@/shared/ui/Button'
import styles from './page.module.scss'

type MarkChoice = 'present' | 'absent' | 'online'

type AttendanceMarkClientProps = {
	lessonId: string
	groupId: string
	initialAttendance: LessonAttendance[]
}

function toChoice(item: LessonAttendance): MarkChoice {
	if (item.status === 'absent') return 'absent'
	if (item.mode === 'online') return 'online'
	return 'present'
}

function toAttendance(
	item: LessonAttendance,
	choice: MarkChoice,
): LessonAttendance {
	if (choice === 'absent') {
		return { ...item, status: 'absent', mode: 'offline' }
	}

	if (choice === 'online') {
		return { ...item, status: 'present', mode: 'online' }
	}

	return { ...item, status: 'present', mode: 'offline' }
}

function IconCheck() {
	return (
		<svg viewBox='0 0 20 20' fill='none' aria-hidden>
			<path
				d='M4.5 10.5 8.2 14 15.5 6'
				stroke='currentColor'
				strokeWidth='2'
				strokeLinecap='round'
				strokeLinejoin='round'
			/>
		</svg>
	)
}

function IconCross() {
	return (
		<svg viewBox='0 0 20 20' fill='none' aria-hidden>
			<path
				d='M5.5 5.5 14.5 14.5M14.5 5.5 5.5 14.5'
				stroke='currentColor'
				strokeWidth='2'
				strokeLinecap='round'
			/>
		</svg>
	)
}

function IconVideo() {
	return (
		<svg viewBox='0 0 20 20' fill='none' aria-hidden>
			<rect
				x='2.5'
				y='5'
				width='10'
				height='10'
				rx='2'
				stroke='currentColor'
				strokeWidth='1.8'
			/>
			<path
				d='M12.5 9.2 17 6.5v7l-4.5-2.7V9.2Z'
				stroke='currentColor'
				strokeWidth='1.8'
				strokeLinejoin='round'
			/>
		</svg>
	)
}

export function AttendanceMarkClient({
	lessonId,
	groupId,
	initialAttendance,
}: AttendanceMarkClientProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [attendance, setAttendance] = useState(initialAttendance)
	const [error, setError] = useState('')

	const setChoice = (studentId: string, choice: MarkChoice) => {
		setAttendance(prev =>
			prev.map(item =>
				item.studentId === studentId ? toAttendance(item, choice) : item,
			),
		)
	}

	const handleSave = () => {
		setError('')
		startTransition(async () => {
			try {
				const updated = await updateLessonAttendanceAction(
					lessonId,
					attendance,
					groupId,
				)

				if (!updated) {
					setError('Не удалось сохранить посещаемость')
					return
				}

				router.push(`/support/attendance/${groupId}`)
				router.refresh()
			} catch {
				setError('Не удалось сохранить посещаемость')
			}
		})
	}

	return (
		<>
			<div className={styles.tableWrap}>
				<table className={styles.table}>
					<thead>
						<tr>
							<th className={`${styles.th} ${styles.thName}`}>ФИО</th>
							<th className={`${styles.th} ${styles.thButtons}`}>Отметка</th>
						</tr>
					</thead>
					<tbody>
						{attendance.map(item => {
							const choice = toChoice(item)

							return (
								<tr key={item.studentId} className={styles.tr}>
									<td className={`${styles.td} ${styles.tdName}`}>
										<p className={styles.name}>{item.studentName}</p>
									</td>
									<td className={`${styles.td} ${styles.tdButtons}`}>
										<div className={styles.buttons}>
											<button
												type='button'
												className={[
													styles.markButton,
													styles.markPresent,
													choice === 'present' ? styles.markActive : '',
												]
													.filter(Boolean)
													.join(' ')}
												onClick={() => setChoice(item.studentId, 'present')}
												disabled={isPending}
											>
												Был
												<span className={styles.markIcon}>
													<IconCheck />
												</span>
											</button>
											<button
												type='button'
												className={[
													styles.markButton,
													styles.markAbsent,
													choice === 'absent' ? styles.markActive : '',
												]
													.filter(Boolean)
													.join(' ')}
												onClick={() => setChoice(item.studentId, 'absent')}
												disabled={isPending}
											>
												Не был
												<span className={styles.markIcon}>
													<IconCross />
												</span>
											</button>
											<button
												type='button'
												className={[
													styles.markButton,
													styles.markOnline,
													choice === 'online' ? styles.markActive : '',
												]
													.filter(Boolean)
													.join(' ')}
												onClick={() => setChoice(item.studentId, 'online')}
												disabled={isPending}
											>
												Онлайн
												<span className={styles.markIcon}>
													<IconVideo />
												</span>
											</button>
										</div>
									</td>
								</tr>
							)
						})}
					</tbody>
				</table>
			</div>

			{error ? <p className={styles.error}>{error}</p> : null}

			<div className={styles.footer}>
				<Button onClick={handleSave} disabled={isPending}>
					{isPending ? 'Сохранение…' : 'Сохранить'}
				</Button>
			</div>
		</>
	)
}
