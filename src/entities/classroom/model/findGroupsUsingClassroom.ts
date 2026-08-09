import type { GroupFull } from '@/entities/group'

/**
 * Группы, которые прямо сейчас или скоро ведут занятия в этой аудитории
 * (active/planned) — блокируют удаление аудитории. Завершённые/архивные
 * группы не считаются: уроки там больше не идут, это уже история.
 */
export function findGroupsUsingClassroom(
	classroomId: string,
	groups: GroupFull[],
): GroupFull[] {
	return groups.filter(
		group =>
			group.classroomId === classroomId &&
			(group.status === 'active' || group.status === 'planned'),
	)
}
