/** Переиспользуемый редактор кода на Monaco (только клиент). */

'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import styles from './CodeEditor.module.scss'

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
	ssr: false,
	loading: () => (
		<div className={styles.loading}>Загрузка редактора…</div>
	),
})

type CodeEditorProps = {
	value: string
	onChange: (value: string) => void
	language?: string
	height?: number | string
	readOnly?: boolean
	className?: string
}

export function CodeEditor({
	value,
	onChange,
	language = 'javascript',
	height = 320,
	readOnly = false,
	className,
}: CodeEditorProps) {
	const [overflowNode, setOverflowNode] = useState<HTMLDivElement | null>(
		null,
	)

	useEffect(() => {
		const node = document.createElement('div')
		// monaco-editor + vs-dark: без этого подсказки без стилей / невидимы
		node.className = `monaco-editor vs-dark ${styles.overflowRoot}`
		document.body.appendChild(node)
		setOverflowNode(node)

		return () => {
			node.remove()
		}
	}, [])

	return (
		<div className={[styles.root, className].filter(Boolean).join(' ')}>
			{overflowNode ? (
				<MonacoEditor
					height={height}
					language={language}
					value={value}
					theme='vs-dark'
					onChange={next => onChange(next ?? '')}
					options={{
						minimap: { enabled: false },
						fontSize: 13,
						lineNumbers: 'on',
						scrollBeyondLastLine: true,
						wordWrap: 'on',
						tabSize: 2,
						readOnly,
						automaticLayout: true,
						padding: { top: 12, bottom: 12 },
						fixedOverflowWidgets: true,
						overflowWidgetsDomNode: overflowNode,
						suggest: {
							shareSuggestSelections: true,
						},
					}}
				/>
			) : (
				<div className={styles.loading}>Загрузка редактора…</div>
			)}
		</div>
	)
}
