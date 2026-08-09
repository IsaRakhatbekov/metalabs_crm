'use client'

/**
 * Прогресс по плану: «X из Y» + прогресс-бар, лог записей (кто/когда).
 * Кнопка «+1» — только там, где canLog. Откат записи = реальное отчисление
 * студента (тот же путь, что и в его профиле) с причиной из справочника
 * «Причины ухода» — запись в отчёте директора появится сама.
 */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { LeaveReasonFull } from '@/entities/leave-reason'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { Select } from '@/shared/ui/Select'
import { logEmployeePlanProgressAction } from '../api/logEmployeePlanProgressAction'
import { revokeEmployeePlanProgressAction } from '../api/revokeEmployeePlanProgressAction'
import type { EmployeePlan } from '../model/types'
import styles from './PlanProgressPanel.module.scss'

const NEW_REASON = '__new__'

export type PlanProgressStudentOption = {
	id: string
	label: string
}

type PlanProgressPanelProps = {
	employeeId: string
	plan: EmployeePlan
	canLog: boolean
	canRevoke: boolean
	students?: PlanProgressStudentOption[]
	leaveReasons?: LeaveReasonFull[]
}

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

/** Пытаемся сразу угадать студента по имени, указанному при логировании +1. */
function guessStudentId(
	note: string | undefined,
	students: PlanProgressStudentOption[],
): string {
	if (!note) return ''
	const needle = note.trim().toLowerCase()
	if (!needle) return ''
	return students.find(item => item.label.toLowerCase().includes(needle))?.id ?? ''
}

export function PlanProgressPanel({
	employeeId,
	plan,
	canLog,
	canRevoke,
	students = [],
	leaveReasons = [],
}: PlanProgressPanelProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [note, setNote] = useState('')
	const [error, setError] = useState('')
	const [showEntries, setShowEntries] = useState(false)
	const [revokingId, setRevokingId] = useState<string | null>(null)
	const [revokeStudentId, setRevokeStudentId] = useState('')
	const [revokeReasonId, setRevokeReasonId] = useState('')
	const [newReasonLabel, setNewReasonLabel] = useState('')
	const [revokeComment, setRevokeComment] = useState('')

	const activeEntries = plan.progress.filter(item => !item.revokedAt)
	const current = activeEntries.length
	const percent = plan.targetValue > 0 ? (current / plan.targetValue) * 100 : 0
	const sortedEntries = [...plan.progress].sort((a, b) =>
		b.loggedAt.localeCompare(a.loggedAt),
	)
	const isNewReason = revokeReasonId === NEW_REASON
	const reasonOptions = [
		...leaveReasons.map(reason => ({ value: reason.id, label: reason.label })),
		{ value: NEW_REASON, label: 'Создать новую причину' },
	]

	const handleLog = () => {
		setError('')
		startTransition(async () => {
			const result = await logEmployeePlanProgressAction({
				employeeId,
				planId: plan.id,
				note: note.trim() || undefined,
			})
			if (!result.ok) {
				setError(result.error)
				return
			}
			setNote('')
			router.refresh()
		})
	}

	const startRevoke = (progressId: string, entryNote: string | undefined) => {
		setError('')
		setRevokeStudentId(guessStudentId(entryNote, students))
		setRevokeReasonId('')
		setNewReasonLabel('')
		setRevokeComment('')
		setRevokingId(progressId)
	}

	const cancelRevoke = () => {
		setRevokingId(null)
	}

	const confirmRevoke = (progressId: string) => {
		if (!revokeStudentId) {
			setError('Выберите студента')
			return
		}
		if (!revokeReasonId) {
			setError('Выберите причину ухода')
			return
		}
		if (isNewReason && !newReasonLabel.trim()) {
			setError('Укажите новую причину')
			return
		}
		setError('')
		startTransition(async () => {
			const result = await revokeEmployeePlanProgressAction({
				employeeId,
				planId: plan.id,
				progressId,
				studentId: revokeStudentId,
				reasonId: revokeReasonId,
				newReasonLabel: isNewReason ? newReasonLabel.trim() : undefined,
				comment: revokeComment.trim() || undefined,
			})
			if (!result.ok) {
				setError(result.error)
				return
			}
			setRevokingId(null)
			router.refresh()
		})
	}

	return (
		<div className={styles.root}>
			<ProgressBar value={percent} label={`${current} из ${plan.targetValue}`} />

			{canLog ? (
				<div className={styles.logRow}>
					<Input
						placeholder='Кто записался (необязательно)'
						value={note}
						onChange={event => setNote(event.target.value)}
						disabled={isPending}
						onKeyDown={event => {
							if (event.key === 'Enter') {
								event.preventDefault()
								handleLog()
							}
						}}
					/>
					<Button
						type='button'
						variant='secondary'
						onClick={handleLog}
						disabled={isPending}
					>
						+1
					</Button>
				</div>
			) : null}

			{error ? <p className={styles.error}>{error}</p> : null}

			{plan.progress.length > 0 ? (
				<button
					type='button'
					className={styles.toggle}
					onClick={() => setShowEntries(show => !show)}
				>
					{showEntries
						? 'Скрыть записи'
						: `Показать записи (${activeEntries.length})`}
				</button>
			) : null}

			{showEntries ? (
				<ul className={styles.entries}>
					{sortedEntries.map(entry => (
						<li
							key={entry.id}
							className={[
								styles.entry,
								entry.revokedAt ? styles.entryRevoked : '',
							]
								.filter(Boolean)
								.join(' ')}
						>
							<span className={styles.entryText}>
								{entry.note || 'Без комментария'} · {formatDate(entry.loggedAt)}
							</span>

							{entry.revokedAt ? (
								<span className={styles.revokedNote}>
									Отчислен: {entry.revokedReason}
								</span>
							) : canRevoke ? (
								revokingId === entry.id ? (
									<div className={styles.revokeForm}>
										<Select
											placeholder='Студент'
											options={students.map(item => ({
												value: item.id,
												label: item.label,
											}))}
											value={revokeStudentId}
											onChange={setRevokeStudentId}
											disabled={isPending}
										/>
										<Select
											placeholder='Причина ухода'
											options={reasonOptions}
											value={revokeReasonId}
											onChange={value => {
												setRevokeReasonId(value)
												if (value !== NEW_REASON) setNewReasonLabel('')
											}}
											disabled={isPending}
										/>
										{isNewReason ? (
											<Input
												placeholder='Новая причина'
												value={newReasonLabel}
												onChange={event =>
													setNewReasonLabel(event.target.value)
												}
												disabled={isPending}
											/>
										) : null}
										<Input
											placeholder='Комментарий (необязательно)'
											value={revokeComment}
											onChange={event => setRevokeComment(event.target.value)}
											disabled={isPending}
										/>
										<div className={styles.revokeActions}>
											<Button
												type='button'
												variant='secondary'
												onClick={() => confirmRevoke(entry.id)}
												disabled={isPending}
											>
												Отчислить и откатить
											</Button>
											<Button
												type='button'
												variant='secondary'
												onClick={cancelRevoke}
												disabled={isPending}
											>
												Отмена
											</Button>
										</div>
									</div>
								) : (
									<button
										type='button'
										className={styles.revokeLink}
										onClick={() => startRevoke(entry.id, entry.note)}
									>
										Откатить
									</button>
								)
							) : null}
						</li>
					))}
				</ul>
			) : null}
		</div>
	)
}
