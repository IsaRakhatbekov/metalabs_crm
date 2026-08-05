import { PREVIEW_MESSAGE_SOURCE } from './buildPreviewDocument'

export type PreviewConsoleLevel = 'log' | 'info' | 'warn' | 'error'

export type PreviewConsoleMessage = {
	level: PreviewConsoleLevel
	text: string
}

const LEVELS: PreviewConsoleLevel[] = ['log', 'info', 'warn', 'error']

/** Разбирает MessageEvent.data из превью-iframe в типизированное сообщение консоли. */
export function parsePreviewConsoleMessage(
	data: unknown,
): PreviewConsoleMessage | null {
	if (typeof data !== 'object' || data === null) return null

	const record = data as Record<string, unknown>
	if (record.source !== PREVIEW_MESSAGE_SOURCE) return null
	if (typeof record.level !== 'string') return null
	if (!LEVELS.includes(record.level as PreviewConsoleLevel)) return null
	if (!Array.isArray(record.args)) return null

	return {
		level: record.level as PreviewConsoleLevel,
		text: record.args.map(String).join(' '),
	}
}
