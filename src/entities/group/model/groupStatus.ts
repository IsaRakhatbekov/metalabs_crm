/** Подписи и опции статуса группы. */

import type { GroupStatus } from './types'

export const GROUP_STATUS_LABEL: Record<GroupStatus, string> = {
	planned: 'Запланирована',
	active: 'Активна',
	completed: 'Завершена',
	archived: 'Архив',
}

export const GROUP_STATUS_OPTIONS: Array<{
	value: GroupStatus
	label: string
}> = (
	Object.entries(GROUP_STATUS_LABEL) as Array<[GroupStatus, string]>
).map(([value, label]) => ({ value, label }))
