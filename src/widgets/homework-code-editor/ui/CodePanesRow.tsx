'use client'

import { CodeEditor } from '@/shared/ui/CodeEditor'
import type { HomeworkCodeEditorProps } from '../model/types'
import styles from './HomeworkCodeEditor.module.scss'

const PANE_HEIGHT = 260

export function CodePanesRow(props: HomeworkCodeEditorProps) {
	const { mode, value } = props
	const readOnly = mode === 'readonly'

	return (
		<div className={styles.panesRow}>
			<div className={styles.pane}>
				<p className={styles.paneLabel}>HTML</p>
				<CodeEditor
					value={value.html}
					onChange={next =>
						mode === 'edit' && props.onChange({ ...value, html: next })
					}
					language='html'
					height={PANE_HEIGHT}
					readOnly={readOnly}
				/>
			</div>
			<div className={styles.pane}>
				<p className={styles.paneLabel}>CSS</p>
				<CodeEditor
					value={value.css}
					onChange={next =>
						mode === 'edit' && props.onChange({ ...value, css: next })
					}
					language='css'
					height={PANE_HEIGHT}
					readOnly={readOnly}
				/>
			</div>
			<div className={styles.pane}>
				<p className={styles.paneLabel}>JS</p>
				<CodeEditor
					value={value.js}
					onChange={next =>
						mode === 'edit' && props.onChange({ ...value, js: next })
					}
					language='javascript'
					height={PANE_HEIGHT}
					readOnly={readOnly}
				/>
			</div>
		</div>
	)
}
