import type { GroupFull } from './types'

/** Список групп для отображения: архивные всегда в конце, остальной порядок не трогаем. */
export function sortGroupsArchivedLast(groups: GroupFull[]): GroupFull[] {
	return [...groups].sort((a, b) => {
		const aArchived = a.status === 'archived' ? 1 : 0
		const bArchived = b.status === 'archived' ? 1 : 0
		return aArchived - bArchived
	})
}
