/** Форма сдачи ДЗ: Monaco слева, превью/запуск справа, отправка на проверку. */

'use client'

import {
	submitHomeworkAction,
	type HomeworkSubmissionStatus,
} from '@/entities/homework'
import { Button } from '@/shared/ui/Button'
import { CodeEditor } from '@/shared/ui/CodeEditor'
import { useMemo, useState, useTransition } from 'react'
import styles from './page.module.scss'

type LessonHomeworkFormProps = {
	homeworkId: string
	studentId: string
	homeworkTitle: string
	initialCode?: string | null
	status: HomeworkSubmissionStatus
	feedback?: string | null
	score?: number | null
}

type PreviewKind = 'html' | 'css' | 'js'

type RunResult =
	| { mode: 'preview'; srcDoc: string }
	| { mode: 'console'; ok: boolean; text: string }

const STATUS_NOTE: Record<HomeworkSubmissionStatus, string | null> = {
	not_submitted: null,
	on_review: 'ДЗ отправлено и ждёт проверки',
	returned: 'Работу вернули на доработку. Исправьте код и сдайте снова',
	accepted: 'ДЗ проверено, балл выставлен',
}

const EDITOR_HEIGHT = 400

const DEFAULT_CODE = `// Напишите решение здесь
console.log('Привет, MetaLabs!')
`

function detectKind(code: string): PreviewKind {
	const trimmed = code.trim()
	if (!trimmed) return 'js'

	if (
		/^<!doctype/i.test(trimmed) ||
		/^<html[\s>]/i.test(trimmed) ||
		/^<[a-z][\s\S]*>/i.test(trimmed)
	) {
		return 'html'
	}

	// CSS: селекторы / свойства, без типичного JS
	if (
		/[{;]\s*$/m.test(trimmed) &&
		/[.#]?[a-zA-Z_-][\w-]*\s*\{/.test(trimmed) &&
		!/\b(function|const|let|var|=>|console\.)\b/.test(trimmed)
	) {
		return 'css'
	}

	return 'js'
}

function buildHtmlPreview(code: string): string {
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { margin: 16px; font-family: system-ui, sans-serif; color: #111; background: #fff; }
</style>
</head>
<body>
${code}
</body>
</html>`
}

function buildCssPreview(code: string): string {
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
${code}
</style>
</head>
<body>
  <div class="demo">
    <h1>Превью CSS</h1>
    <p>Пример текста для проверки стилей.</p>
    <div class="row">
      <div class="card">Блок 1</div>
      <div class="card">Блок 2</div>
      <div class="card">Блок 3</div>
    </div>
    <button type="button">Кнопка</button>
  </div>
</body>
</html>`
}

function formatLogValue(value: unknown): string {
	if (typeof value === 'string') return value
	if (typeof value === 'number' || typeof value === 'boolean' || value == null) {
		return String(value)
	}
	try {
		return JSON.stringify(value, null, 2)
	} catch {
		return String(value)
	}
}

function runJavaScript(code: string): RunResult {
	const logs: string[] = []
	const original = {
		log: console.log,
		info: console.info,
		warn: console.warn,
		error: console.error,
	}

	const capture = (...args: unknown[]) => {
		logs.push(args.map(formatLogValue).join(' '))
	}

	console.log = capture
	console.info = capture
	console.warn = capture
	console.error = capture

	try {
		const runner = new Function(code)
		runner()
		return {
			mode: 'console',
			ok: true,
			text: logs.length > 0 ? logs.join('\n') : '(код выполнен, вывода нет)',
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		return {
			mode: 'console',
			ok: false,
			text:
				logs.length > 0
					? `${logs.join('\n')}\n\nОшибка: ${message}`
					: message,
		}
	} finally {
		console.log = original.log
		console.info = original.info
		console.warn = original.warn
		console.error = original.error
	}
}

function runCode(code: string): RunResult {
	const kind = detectKind(code)

	if (kind === 'html') {
		return { mode: 'preview', srcDoc: buildHtmlPreview(code) }
	}

	if (kind === 'css') {
		return { mode: 'preview', srcDoc: buildCssPreview(code) }
	}

	return runJavaScript(code)
}

function editorLanguage(kind: PreviewKind): string {
	if (kind === 'html') return 'html'
	if (kind === 'css') return 'css'
	return 'javascript'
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
	const [code, setCode] = useState(
		initialCode?.trim() ? initialCode : `// ${homeworkTitle}\n${DEFAULT_CODE}`,
	)
	const [status, setStatus] = useState(initialStatus)
	const [feedback, setFeedback] = useState(initialFeedback ?? null)
	const [score, setScore] = useState(initialScore ?? null)
	const [error, setError] = useState<string | null>(null)
	const [runResult, setRunResult] = useState<RunResult | null>(null)
	const [isPending, startTransition] = useTransition()

	const kind = useMemo(() => detectKind(code), [code])
	const alreadyAccepted = status === 'accepted'
	const canSubmit = !alreadyAccepted && code.trim().length > 0

	function handleRun() {
		if (!code.trim()) return
		setRunResult(runCode(code))
	}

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
			<div className={styles.workspace}>
				<div className={styles.editorPane}>
					<p className={styles.paneLabel}>Редактор</p>
					<div id='homework-code' className={styles.editorWrap}>
						<CodeEditor
							value={code}
							onChange={next => {
								setCode(next)
								setRunResult(null)
							}}
							language={editorLanguage(kind)}
							height={EDITOR_HEIGHT}
						/>
						<div className={styles.editorRun}>
							<Button
								type='button'
								variant='secondary'
								className={styles.runButton}
								onClick={handleRun}
								disabled={!code.trim()}
							>
								Запустить
							</Button>
						</div>
					</div>
				</div>

				<div className={styles.previewPane}>
					<p className={styles.paneLabel}>
						{runResult?.mode === 'preview' ? 'Превью' : 'Результат запуска'}
					</p>
					<div className={styles.previewBox} aria-live='polite'>
						{runResult?.mode === 'preview' ? (
							<iframe
								title='Превью кода'
								className={styles.previewFrame}
								sandbox='allow-scripts'
								srcDoc={runResult.srcDoc}
							/>
						) : runResult?.mode === 'console' ? (
							<pre
								className={
									runResult.ok ? styles.previewOk : styles.previewError
								}
							>
								{runResult.text}
							</pre>
						) : (
							<p className={styles.previewPlaceholder}>
								Нажмите «Запустить»: HTML/CSS откроются в превью, JS в
								консоли справа
							</p>
						)}
					</div>
				</div>
			</div>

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
