/**
 * Список сдавших ДЗ + просмотр кода + проверка / возврат.
 * Принять: reviewHomeworkAction → POST /homeworks/:id/review
 * Вернуть: returnHomeworkAction → POST /homeworks/:id/return
 */

'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import {
	GRADE_LEVELS,
	GRADE_LEVEL_LABEL,
	gradeLevelForScore,
	returnHomeworkAction,
	reviewHomeworkAction,
	scoreForGradeLevel,
	type GradeLevel,
	type HomeworkSubmissionStatus,
} from '@/entities/homework'
import { Button } from '@/shared/ui/Button'
import { CodeEditor } from '@/shared/ui/CodeEditor'
import { Textarea } from '@/shared/ui/Textarea'
import styles from './page.module.scss'

/** Пока нет авторизации — фиксированный саппорт из моков. */
const CURRENT_SUPPORT_ID = 'user-s1'

export type HomeworkSubmissionItem = {
	studentId: string
	studentName: string
	code: string
	status: HomeworkSubmissionStatus
	score: number | null
	feedback: string | null
}

type NotSubmittedStudent = {
	id: string
	fullName: string
}

type HomeworkSubmissionsPanelProps = {
	homeworkId: string
	maxScore: number
	items: HomeworkSubmissionItem[]
	notSubmittedStudents: NotSubmittedStudent[]
}

/** Готовые фразы для комментария (на Вы). */
const FEEDBACK_PHRASES = [
	'Отличная работа',
	'Хороший прогресс, так держать!',
	'Сильное решение, почти идеально!',
	'Уже близко к цели, чуть доработайте',
	'Видно рост по сравнению с прошлыми работами',
	'Пока не принимаю, доработайте и пришлите снова',
] as const

const STATUS_LABEL: Record<HomeworkSubmissionStatus, string> = {
	not_submitted: 'Не сдано',
	on_review: 'На проверке',
	returned: 'Возвращено',
	accepted: 'Принято',
}

type ReviewDraft = {
	feedback: string
	gradeLevel: GradeLevel | null
}

const EMPTY_DRAFT: ReviewDraft = {
	feedback: '',
	gradeLevel: null,
}

/** Вставляет фразу в конец комментария — саппорт может дописать дальше. */
function appendPhrase(current: string, phrase: string): string {
	const trimmed = current.trimEnd()
	if (!trimmed) return phrase
	return `${trimmed} ${phrase}`
}

function IconCheck() {
	return (
		<svg viewBox='0 0 16 16' fill='none' aria-hidden className={styles.checkIcon}>
			<path
				d='M3.5 8.2 6.6 11.2 12.5 4.5'
				stroke='currentColor'
				strokeWidth='2'
				strokeLinecap='round'
				strokeLinejoin='round'
			/>
		</svg>
	)
}

function resolveScore(draft: ReviewDraft, maxScore: number): number | null {
	if (!draft.gradeLevel) return null
	return scoreForGradeLevel(draft.gradeLevel, maxScore)
}

export function HomeworkSubmissionsPanel({
	homeworkId,
	maxScore,
	items: initialItems,
	notSubmittedStudents,
}: HomeworkSubmissionsPanelProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [items, setItems] = useState(initialItems)
	const [selectedId, setSelectedId] = useState(initialItems[0]?.studentId ?? null)
	const [drafts, setDrafts] = useState<Record<string, ReviewDraft>>({})
	const [error, setError] = useState('')

	const itemsSignature = initialItems
		.map(
			item =>
				`${item.studentId}:${item.status}:${item.score ?? ''}:${item.feedback ?? ''}`,
		)
		.join('|')

	useEffect(() => {
		setItems(initialItems)
	}, [itemsSignature, initialItems])

	const submittedItems = items.filter(item => item.status !== 'returned')
	const returnedItems = items.filter(item => item.status === 'returned')

	const selected =
		items.find(item => item.studentId === selectedId) ??
		submittedItems[0] ??
		returnedItems[0] ??
		null

	const canReview = selected?.status === 'on_review'

	const draft = selected
		? (drafts[selected.studentId] ?? EMPTY_DRAFT)
		: EMPTY_DRAFT

	/** Для уже проверенных — показываем сохранённые балл и комментарий. */
	const shownFeedback = canReview
		? draft.feedback
		: (selected?.feedback ?? '')
	const activeGradeLevel = canReview
		? draft.gradeLevel
		: selected?.score != null
			? gradeLevelForScore(selected.score, maxScore)
			: null

	const updateDraft = (studentId: string, patch: Partial<ReviewDraft>) => {
		setDrafts(prev => ({
			...prev,
			[studentId]: {
				...(prev[studentId] ?? EMPTY_DRAFT),
				...patch,
			},
		}))
	}

	const applySubmissionUpdate = (
		studentId: string,
		submission: {
			status: HomeworkSubmissionStatus
			score: number | null
			feedback: string | null
		},
	) => {
		setItems(prev =>
			prev.map(item =>
				item.studentId === studentId
					? {
							...item,
							status: submission.status,
							score: submission.score,
							feedback: submission.feedback,
						}
					: item,
			),
		)
		updateDraft(studentId, EMPTY_DRAFT)
		router.refresh()
	}

	const handleSubmit = () => {
		if (!selected || !canReview) return

		setError('')

		const studentId = selected.studentId
		const feedback = draft.feedback.trim()
		const score = resolveScore(draft, maxScore)

		if (score == null) {
			setError('Выберите оценку')
			return
		}

		if (!Number.isInteger(score) || score < 0 || score > maxScore) {
			setError(`Балл — целое число от 0 до ${maxScore}`)
			return
		}

		if (!feedback) {
			setError('Оставьте комментарий')
			return
		}

		const payload = {
			studentId,
			score,
			feedback,
			reviewedBy: CURRENT_SUPPORT_ID,
		}

		startTransition(async () => {
			try {
				const updated = await reviewHomeworkAction(homeworkId, payload)

				if (!updated) {
					setError('Не удалось отправить проверку')
					return
				}

				const submission = updated.submissions.find(
					item => item.studentId === studentId,
				)

				if (!submission) {
					setError('Не удалось отправить проверку')
					return
				}

				applySubmissionUpdate(studentId, submission)
			} catch (submitError) {
				setError(
					submitError instanceof Error
						? submitError.message
						: 'Не удалось отправить проверку',
				)
			}
		})
	}

	const handleReturn = () => {
		if (!selected || !canReview) return

		setError('')

		const studentId = selected.studentId
		const feedback = draft.feedback.trim()

		if (!feedback) {
			setError('Оставьте комментарий')
			return
		}

		const payload = {
			studentId,
			feedback,
			reviewedBy: CURRENT_SUPPORT_ID,
		}

		startTransition(async () => {
			try {
				const updated = await returnHomeworkAction(homeworkId, payload)

				if (!updated) {
					setError('Не удалось вернуть работу')
					return
				}

				const submission = updated.submissions.find(
					item => item.studentId === studentId,
				)

				if (!submission) {
					setError('Не удалось вернуть работу')
					return
				}

				applySubmissionUpdate(studentId, submission)
			} catch (submitError) {
				setError(
					submitError instanceof Error
						? submitError.message
						: 'Не удалось вернуть работу',
				)
			}
		})
	}

	return (
		<div className={styles.submissionsLayout}>
			<div className={styles.submissionsSidebar}>
				<div className={styles.sidebarSection}>
					<h3 className={styles.submissionsTitle}>Сдали работу</h3>
					{submittedItems.length === 0 ? (
						<p className={styles.emptyText}>Пока никто не сдал</p>
					) : (
						<ul className={styles.submissionsList}>
							{submittedItems.map(item => {
								const isActive = item.studentId === selected?.studentId
								const isChecked = item.status === 'accepted'
								const gradeLabel =
									item.score != null
										? GRADE_LEVEL_LABEL[gradeLevelForScore(item.score, maxScore)]
										: null
								const statusText = isChecked
									? `Проверено${gradeLabel ? ` · ${gradeLabel}` : ''}`
									: `${STATUS_LABEL[item.status]}${gradeLabel ? ` · ${gradeLabel}` : ''}`

								return (
									<li key={item.studentId}>
										<button
											type='button'
											className={[
												styles.submissionItem,
												isActive ? styles.submissionItemActive : '',
											]
												.filter(Boolean)
												.join(' ')}
											onClick={() => {
												setSelectedId(item.studentId)
												setError('')
											}}
										>
											<span className={styles.submissionNameRow}>
												<span className={styles.submissionName}>
													{item.studentName}
												</span>
												{isChecked ? <IconCheck /> : null}
											</span>
											<span
												className={[
													styles.submissionStatus,
													isChecked ? styles.submissionStatusChecked : '',
												]
													.filter(Boolean)
													.join(' ')}
											>
												{statusText}
											</span>
										</button>
									</li>
								)
							})}
						</ul>
					)}
				</div>

				<hr className={styles.sidebarDivider} />

				<div className={styles.sidebarSection}>
					<h3 className={styles.submissionsTitle}>Не сдали</h3>
					{notSubmittedStudents.length === 0 ? (
						<p className={styles.emptyText}>Сдали все</p>
					) : (
						<ul className={styles.notSubmittedList}>
							{notSubmittedStudents.map(student => (
								<li key={student.id} className={styles.notSubmittedItem}>
									{student.fullName}
								</li>
							))}
						</ul>
					)}
				</div>

				<hr className={styles.sidebarDivider} />

				<div className={styles.sidebarSection}>
					<h3 className={styles.submissionsTitle}>Возвращено</h3>
					{returnedItems.length === 0 ? (
						<p className={styles.emptyText}>Нет возвращённых</p>
					) : (
						<ul className={styles.submissionsList}>
							{returnedItems.map(item => {
								const isActive = item.studentId === selected?.studentId
								const gradeLabel =
									item.score != null
										? GRADE_LEVEL_LABEL[gradeLevelForScore(item.score, maxScore)]
										: null
								const statusText = `Возвращено${gradeLabel ? ` · ${gradeLabel}` : ''}`

								return (
									<li key={item.studentId}>
										<button
											type='button'
											className={[
												styles.submissionItem,
												isActive ? styles.submissionItemActive : '',
											]
												.filter(Boolean)
												.join(' ')}
											onClick={() => {
												setSelectedId(item.studentId)
												setError('')
											}}
										>
											<span className={styles.submissionName}>
												{item.studentName}
											</span>
											<span
												className={[
													styles.submissionStatus,
													styles.submissionStatusReturned,
												].join(' ')}
											>
												{statusText}
											</span>
										</button>
									</li>
								)
							})}
						</ul>
					)}
				</div>
			</div>

			<div className={styles.submissionReview}>
				{selected ? (
					<>
						<div className={styles.submissionEditor}>
							<CodeEditor
								value={selected.code}
								onChange={() => {}}
								readOnly
								height={400}
							/>
						</div>

						<div className={styles.feedbackBlock}>
							<Textarea
								label='Комментарий'
								className={styles.feedbackInput}
								value={shownFeedback}
								onChange={event => {
									if (!canReview) return
									updateDraft(selected.studentId, {
										feedback: event.target.value,
									})
								}}
								rows={4}
								readOnly={!canReview}
								disabled={!canReview}
							/>

							{canReview ? (
								<>
									<p className={styles.phraseHint}>
										Можно вставить фразу и дописать комментарий
									</p>
									<div className={styles.phraseList}>
										{FEEDBACK_PHRASES.map(phrase => (
											<button
												key={phrase}
												type='button'
												className={styles.phraseChip}
												disabled={isPending}
												onClick={() =>
													updateDraft(selected.studentId, {
														feedback: appendPhrase(
															draft.feedback,
															phrase,
														),
													})
												}
											>
												{phrase}
											</button>
										))}
									</div>
								</>
							) : null}
						</div>

						<div className={styles.scoreBlock}>
							<span className={styles.feedbackLabel}>Оценка</span>
							<div className={styles.scoreButtons}>
								{GRADE_LEVELS.map(level => (
									<button
										key={level}
										type='button'
										className={[
											styles.scoreChip,
											activeGradeLevel === level ? styles.scoreChipActive : '',
										]
											.filter(Boolean)
											.join(' ')}
										disabled={!canReview || isPending}
										onClick={() =>
											updateDraft(selected.studentId, { gradeLevel: level })
										}
									>
										{GRADE_LEVEL_LABEL[level]}
									</button>
								))}
							</div>
						</div>

						{error ? <p className={styles.reviewError}>{error}</p> : null}

						{canReview ? (
							<div className={styles.reviewActions}>
								<Button
									variant='danger'
									onClick={handleReturn}
									disabled={isPending}
								>
									Вернуть
								</Button>
								<Button onClick={handleSubmit} disabled={isPending}>
									{isPending ? 'Отправка…' : 'Отправить'}
								</Button>
							</div>
						) : null}
					</>
				) : null}
			</div>
		</div>
	)
}
