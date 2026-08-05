/** Форма сдачи ДЗ: CodePen-редактор (HTML/CSS/JS) + отправка на проверку. */

'use client'

import {
	submitHomeworkAction,
	type HomeworkCode,
	type HomeworkSubmissionStatus,
} from '@/entities/homework'
import { Button } from '@/shared/ui/Button'
import { HomeworkCodeEditor } from '@/widgets/homework-code-editor'
import { useState, useTransition } from 'react'
import styles from './page.module.scss'

type LessonHomeworkFormProps = {
	homeworkId: string
	studentId: string
	homeworkTitle: string
	initialCode?: HomeworkCode | null
	status: HomeworkSubmissionStatus
	feedback?: string | null
	score?: number | null
}

const STATUS_NOTE: Record<HomeworkSubmissionStatus, string | null> = {
	not_submitted: null,
	on_review: 'ДЗ отправлено и ждёт проверки',
	returned: 'Работу вернули на доработку. Исправьте код и сдайте снова',
	accepted: 'ДЗ проверено, балл выставлен',
}

function defaultCode(homeworkTitle: string): HomeworkCode {
	return {
		html: `<!-- ${homeworkTitle} -->\n<h1>Привет, MetaLabs!</h1>`,
		css: 'h1 {\n  color: #6366f1;\n}',
		js: "console.log('Привет, MetaLabs!')",
	}
}

function hasContent(code: HomeworkCode): boolean {
	return Boolean(code.html.trim() || code.css.trim() || code.js.trim())
}

export function LessonHomeworkForm({
	homeworkId,
	studentId,
	homeworkTitle,
	initialCode,
	status: initialStatus,
	feedback: initialFeedback,
	score: initialScore,
}: LessonHomeworkFormProps) {
	const [code, setCode] = useState<HomeworkCode>(
		initialCode && hasContent(initialCode)
			? initialCode
			: defaultCode(homeworkTitle),
	)
	const [status, setStatus] = useState(initialStatus)
	const [feedback, setFeedback] = useState(initialFeedback ?? null)
	const [score, setScore] = useState(initialScore ?? null)
	const [error, setError] = useState<string | null>(null)
	const [isPending, startTransition] = useTransition()

	const alreadyAccepted = status === 'accepted'
	const canSubmit = !alreadyAccepted && hasContent(code)

	function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (!canSubmit || isPending) return

		setError(null)

		startTransition(async () => {
			try {
				const updated = await submitHomeworkAction(homeworkId, {
					studentId,
					code,
				})

				if (!updated) {
					setError('Не удалось отправить задание')
					return
				}

				const submission = updated.submissions.find(
					item => item.studentId === studentId,
				)

				setStatus(submission?.status ?? 'on_review')
				setFeedback(submission?.feedback ?? null)
				setScore(submission?.score ?? null)
			} catch (submitError) {
				setError(
					submitError instanceof Error
						? submitError.message
						: 'Не удалось отправить задание',
				)
			}
		})
	}

	return (
		<form className={styles.submitForm} onSubmit={handleSubmit}>
			<HomeworkCodeEditor mode='edit' value={code} onChange={setCode} />

			<div className={styles.actions}>
				{STATUS_NOTE[status] ? (
					<p
						className={
							status === 'returned' ? styles.returnedNote : styles.sentNote
						}
					>
						{STATUS_NOTE[status]}
					</p>
				) : null}
				{error ? <p className={styles.errorNote}>{error}</p> : null}
				{!alreadyAccepted ? (
					<Button
						type='submit'
						variant='primary'
						disabled={!canSubmit || isPending}
					>
						{isPending ? 'Отправка…' : 'Отправить на проверку'}
					</Button>
				) : null}
			</div>

			<hr className={styles.divider} />

			<section className={styles.reviewBox} aria-label='Обратная связь'>
				<h3 className={styles.reviewTitle}>Обратная связь</h3>
				{feedback ? (
					<>
						<p className={styles.reviewText}>{feedback}</p>
						{score != null ? (
							<p className={styles.reviewScore}>Балл: {score}</p>
						) : null}
					</>
				) : (
					<p className={styles.reviewEmpty}>
						После проверки ментор или саппорт оставит здесь комментарий
					</p>
				)}
			</section>
		</form>
	)
}
