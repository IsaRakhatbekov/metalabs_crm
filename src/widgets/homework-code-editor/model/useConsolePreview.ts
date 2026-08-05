'use client'

import {
	buildPreviewDocument,
	parsePreviewConsoleMessage,
	type HomeworkCode,
	type PreviewConsoleMessage,
} from '@/entities/homework'
import { useCallback, useEffect, useState } from 'react'

type ConsolePreviewState = {
	srcDoc: string | null
	consoleLines: PreviewConsoleMessage[]
	/** true, если код поменяли после последнего «Запустить» — превью с предыдущего запуска остаётся видно. */
	isStale: boolean
	run: () => void
}

function sameCode(a: HomeworkCode, b: HomeworkCode): boolean {
	return a.html === b.html && a.css === b.css && a.js === b.js
}

/** Собирает превью по кнопке «Запустить» и слушает console.log из sandbox-iframe. */
export function useConsolePreview(code: HomeworkCode): ConsolePreviewState {
	const [srcDoc, setSrcDoc] = useState<string | null>(null)
	const [consoleLines, setConsoleLines] = useState<PreviewConsoleMessage[]>(
		[],
	)
	const [lastRunCode, setLastRunCode] = useState<HomeworkCode | null>(null)

	useEffect(() => {
		function handleMessage(event: MessageEvent) {
			const message = parsePreviewConsoleMessage(event.data)
			if (!message) return
			setConsoleLines(prev => [...prev, message])
		}

		window.addEventListener('message', handleMessage)
		return () => window.removeEventListener('message', handleMessage)
	}, [])

	const run = useCallback(() => {
		setSrcDoc(buildPreviewDocument(code))
		setConsoleLines([])
		setLastRunCode(code)
	}, [code])

	const isStale =
		srcDoc !== null && lastRunCode !== null && !sameCode(code, lastRunCode)

	return { srcDoc, consoleLines, isStale, run }
}
