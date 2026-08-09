import { formatGroupScheduleDays, type GroupFull } from '@/entities/group'

/** Читаемое сообщение для директора: какие группы мешают удалить аудиторию. */
export function formatClassroomInUseError(blockingGroups: GroupFull[]): string {
	const lines = blockingGroups.map(group => {
		const days = formatGroupScheduleDays(group.schedule.days)
		return `• «${group.name}» — ${days}, ментор: ${group.mentor.name}, саппорт: ${group.support.name}`
	})

	return `Нельзя удалить: в аудитории идут занятия —\n${lines.join('\n')}`
}
