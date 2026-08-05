'use client'

import type { HomeworkCode } from '@/entities/homework'
import { Button } from '@/shared/ui/Button'
import { useConsolePreview } from '../model/useConsolePreview'
import styles from './HomeworkCodeEditor.module.scss'

type PreviewPaneProps = {
	code: HomeworkCode
}

export function PreviewPane({ code }: PreviewPaneProps) {
	const { srcDoc, consoleLines, isStale, run } = useConsolePreview(code)

	return (
		<div className={styles.previewPane}>
			<div className={styles.previewHeader}>
				<p className={styles.paneLabel}>
					{srcDoc ? `Превью${isStale ? ' (устарело)' : ''}` : 'Превью'}
				</p>
				<Button type='button' variant='secondary' onClick={run}>
					Запустить
				</Button>
			</div>

			<div
				className={[styles.previewBox, isStale ? styles.previewStale : '']
					.filter(Boolean)
					.join(' ')}
				aria-live='polite'
			>
				{srcDoc ? (
					<iframe
						title='Превью кода'
						className={styles.previewFrame}
						sandbox='allow-scripts'
						srcDoc={srcDoc}
					/>
				) : (
					<p className={styles.previewPlaceholder}>
						Нажмите «Запустить», чтобы увидеть результат
					</p>
				)}
			</div>

			{consoleLines.length > 0 ? (
				<div className={styles.consoleBox}>
					{consoleLines.map((line, index) => (
						<p
							key={index}
							className={
								line.level === 'error'
									? styles.consoleError
									: line.level === 'warn'
										? styles.consoleWarn
										: styles.consoleLine
							}
						>
							{line.text}
						</p>
					))}
				</div>
			) : null}
		</div>
	)
}
