'use client'

/** Фильтры календаря: группы и аудитории (query: groups, classrooms). */

import { Fragment, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import styles from './CalendarScopeFilters.module.scss'

const GROUP_COLORS = [
	'#7C4DFF',
	'#2E90FA',
	'#F79009',
	'#12B76A',
	'#EE46BC',
] as const

const CLASSROOM_COLOR = '#667085'

export type CalendarScopeFilterOption = {
	id: string
	label: string
}

type CalendarScopeFiltersProps = {
	groups: CalendarScopeFilterOption[]
	classrooms: CalendarScopeFilterOption[]
	/** Доп. секция в начале панели (например переключатель слоёв) — попадает в ту же карточку. */
	beforeContent?: ReactNode
}

function parseSelected(
	param: string | null,
	allIds: string[],
): Record<string, boolean> {
	if (!param?.trim()) {
		return Object.fromEntries(allIds.map(id => [id, true]))
	}

	const selected = new Set(
		param
			.split(',')
			.map(part => part.trim())
			.filter(Boolean),
	)

	return Object.fromEntries(allIds.map(id => [id, selected.has(id)]))
}

function toParam(checked: Record<string, boolean>, allIds: string[]): string | null {
	const enabled = allIds.filter(id => checked[id])
	if (enabled.length === 0 || enabled.length === allIds.length) return null
	return enabled.join(',')
}

export function CalendarScopeFilters({
	groups,
	classrooms,
	beforeContent,
}: CalendarScopeFiltersProps) {
	const router = useRouter()
	const pathname = usePathname()
	const searchParams = useSearchParams()

	const groupIds = groups.map(item => item.id)
	const classroomIds = classrooms.map(item => item.id)
	const groupChecked = parseSelected(searchParams.get('groups'), groupIds)
	const classroomChecked = parseSelected(
		searchParams.get('classrooms'),
		classroomIds,
	)

	const patchParams = (patch: {
		groups?: string | null
		classrooms?: string | null
	}) => {
		const params = new URLSearchParams(searchParams.toString())

		if (patch.groups !== undefined) {
			if (patch.groups) params.set('groups', patch.groups)
			else params.delete('groups')
		}

		if (patch.classrooms !== undefined) {
			if (patch.classrooms) params.set('classrooms', patch.classrooms)
			else params.delete('classrooms')
		}

		const query = params.toString()
		router.push(query ? `${pathname}?${query}` : pathname, { scroll: false })
	}

	const onGroupChange = (id: string, next: boolean) => {
		const checked = { ...groupChecked, [id]: next }
		const enabledCount = groupIds.filter(itemId => checked[itemId]).length
		if (enabledCount === 0) return
		patchParams({ groups: toParam(checked, groupIds) })
	}

	const onClassroomChange = (id: string, next: boolean) => {
		const checked = { ...classroomChecked, [id]: next }
		const enabledCount = classroomIds.filter(itemId => checked[itemId]).length
		if (enabledCount === 0) return
		patchParams({ classrooms: toParam(checked, classroomIds) })
	}

	const sections: ReactNode[] = []

	if (beforeContent) sections.push(beforeContent)

	if (groups.length > 0) {
		sections.push(
			<CheckboxGroup
				key='groups'
				aria-label='Группы'
				items={groups.map((group, index) => ({
					id: group.id,
					label: group.label,
					color: GROUP_COLORS[index % GROUP_COLORS.length],
				}))}
				checked={groupChecked}
				onCheckedChange={onGroupChange}
			/>,
		)
	}

	if (classrooms.length > 0) {
		sections.push(
			<CheckboxGroup
				key='classrooms'
				aria-label='Аудитории'
				items={classrooms.map(room => ({
					id: room.id,
					label: room.label,
					color: CLASSROOM_COLOR,
				}))}
				checked={classroomChecked}
				onCheckedChange={onClassroomChange}
			/>,
		)
	}

	if (sections.length === 0) return null

	return (
		<div className={styles.root}>
			{sections.map((section, index) => (
				<Fragment key={index}>
					{index > 0 ? <span className={styles.divider} aria-hidden /> : null}
					{section}
				</Fragment>
			))}
		</div>
	)
}
