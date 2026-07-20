/** Стабильные цвета групп в календаре — одна группа = один цвет. */

export const GROUP_TONE_COUNT = 5

export type CalendarLegendItem = {
	groupId: string
	groupName: string
	toneIndex: number
}

/** Порядок появления групп в данных → индекс палитры */
export function buildGroupToneMap(
	groups: Array<{ groupId: string; groupName: string }>,
): Map<string, number> {
	const map = new Map<string, number>()

	for (const group of groups) {
		if (map.has(group.groupId)) continue
		map.set(group.groupId, map.size % GROUP_TONE_COUNT)
	}

	return map
}

export function buildLegendItems(
	groups: Array<{ groupId: string; groupName: string }>,
): CalendarLegendItem[] {
	const toneMap = buildGroupToneMap(groups)

	return [...toneMap.entries()].map(([groupId, toneIndex]) => {
		const groupName =
			groups.find(group => group.groupId === groupId)?.groupName ?? groupId

		return {
			groupId,
			groupName,
			toneIndex,
		}
	})
}
