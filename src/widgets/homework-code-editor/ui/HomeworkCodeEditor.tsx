'use client'

import type { HomeworkCodeEditorProps } from '../model/types'
import { CodePanesRow } from './CodePanesRow'
import { PreviewPane } from './PreviewPane'
import styles from './HomeworkCodeEditor.module.scss'

/** CodePen-редактор ДЗ: HTML/CSS/JS панели + превью по кнопке «Запустить». */
export function HomeworkCodeEditor(props: HomeworkCodeEditorProps) {
	return (
		<div className={styles.root}>
			<CodePanesRow {...props} />
			<PreviewPane code={props.value} />
		</div>
	)
}
