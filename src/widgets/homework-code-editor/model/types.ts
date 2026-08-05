import type { HomeworkCode } from '@/entities/homework'

export type HomeworkCodeEditorProps =
	| {
			mode: 'edit'
			value: HomeworkCode
			onChange: (next: HomeworkCode) => void
	  }
	| {
			mode: 'readonly'
			value: HomeworkCode
	  }
