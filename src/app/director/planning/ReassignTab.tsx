'use client'

/**
 * Сетка — по центру, чисто визуальная (без кликов по карточкам).
 * Вся логика — в правой панели: выбрал сотрудника → список всех групп,
 * куда его можно перекинуть (свободные — кнопкой, занятые — с подсказкой
 * «поменять местами») → подтверждение → результат «было / стало».
 */

import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'
import { buildGroupToneMap } from '@/entities/calendar'
import type { ClassroomFull } from '@/entities/classroom'
import type { EmployeeFull } from '@/entities/employee'
import {
	collectScheduleConflicts,
	formatGroupScheduleDays,
	type GroupFull,
	parseScheduleRange,
} from '@/entities/group'
import { Button } from '@/shared/ui/Button'
import { Select } from '@/shared/ui/Select'
import type { SwapPrefill } from './PlanningBoard'
import { reassignGroupRoleAction } from './reassignGroupRoleAction'
import type { GroupRole } from './groupRolePatch'
import tabStyles from './ReassignTab.module.scss'
import { WeekGrid, type WeekGridBlock } from './WeekGrid'

type ReassignTabProps = {
	groups: GroupFull[]
	mentors: EmployeeFull[]
	supports: EmployeeFull[]
	classrooms: ClassroomFull[]
	onSwapNeeded: (prefill: SwapPrefill) => void
}

const ROLE_LABEL: Record<GroupRole, string> = {
	mentor: 'Ментор',
	support: 'Саппорт',
}

type Person = { id: string; name: string; role: GroupRole }

type TargetRow = {
	group: GroupFull
	free: boolean
	conflictGroupId?: string
	conflictGroupName?: string
}

type Result = {
	groupName: string
	meta: string
	before: string
	after: string
}

export function ReassignTab({
	groups,
	mentors,
	supports,
	classrooms,
	onSwapNeeded,
}: ReassignTabProps) {
	const router = useRouter()
	const [personId, setPersonId] = useState('')
	const [targetGroupId, setTargetGroupId] = useState<string | null>(null)
	const [result, setResult] = useState<Result | null>(null)
	const [error, setError] = useState('')
	const [isPending, startTransition] = useTransition()

	const classroomsById = useMemo(
		() => new Map(classrooms.map(room => [room.id, room.name])),
		[classrooms],
	)

	const people = useMemo<Person[]>(
		() =>
			[
				...mentors.map(employee => ({
					id: employee.id,
					name: employee.fullName,
					role: 'mentor' as const,
				})),
				...supports.map(employee => ({
					id: employee.id,
					name: employee.fullName,
					role: 'support' as const,
				})),
			].sort((a, b) => a.name.localeCompare(b.name, 'ru')),
		[mentors, supports],
	)

	const personOptions = people.map(person => ({
		value: person.id,
		label: `${person.name} — ${ROLE_LABEL[person.role]}`,
	}))

	const selectedPerson = people.find(person => person.id === personId) ?? null

	const placeLabel = (group: GroupFull): string => {
		if (group.format === 'online') return 'Онлайн'
		return group.classroomId
			? (classroomsById.get(group.classroomId) ?? '—')
			: '—'
	}

	/** Кто работает в группе вместе с выбранным человеком — вторая роль. */
	const partnerLabel = (group: GroupFull, person: Person): string => {
		const otherRole: GroupRole = person.role === 'mentor' ? 'support' : 'mentor'
		return `${ROLE_LABEL[otherRole]}: ${group[otherRole].name}`
	}

	const groupMeta = (group: GroupFull, person: Person): string =>
		`${formatGroupScheduleDays(group.schedule.days)} · ${group.schedule.time} · ${placeLabel(group)} · ${partnerLabel(group, person)}`

	const ownGroups = selectedPerson
		? groups.filter(group => group[selectedPerson.role].id === selectedPerson.id)
		: []

	const targetRows = useMemo<TargetRow[]>(() => {
		if (!selectedPerson) return []
		return groups
			.filter(group => group[selectedPerson.role].id !== selectedPerson.id)
			.map(group => {
				const conflicts = collectScheduleConflicts(groups, {
					classroomId: null,
					mentorId: selectedPerson.role === 'mentor' ? selectedPerson.id : 'unassigned',
					supportId: selectedPerson.role === 'support' ? selectedPerson.id : 'unassigned',
					schedule: group.schedule,
					excludeGroupId: group.id,
				})
				return {
					group,
					free: conflicts.length === 0,
					conflictGroupId: conflicts[0]?.groupId,
					conflictGroupName: conflicts[0]?.groupName,
				}
			})
			.sort((a, b) => {
				if (a.free !== b.free) return a.free ? -1 : 1
				return a.group.name.localeCompare(b.group.name, 'ru')
			})
	}, [groups, selectedPerson])

	const targetGroup = groups.find(group => group.id === targetGroupId) ?? null

	const toneMap = useMemo(
		() =>
			buildGroupToneMap(
				groups.map(group => ({ groupId: group.id, groupName: group.name })),
			),
		[groups],
	)

	const blocks = useMemo<WeekGridBlock[]>(() => {
		const result: WeekGridBlock[] = []
		for (const group of groups) {
			const range = parseScheduleRange(group.schedule.time)
			if (!range) continue
			const isOwn = selectedPerson
				? group[selectedPerson.role].id === selectedPerson.id
				: false
			for (const day of group.schedule.days) {
				result.push({
					id: `${group.id}-${day}`,
					day,
					startMinutes: range.start,
					endMinutes: range.end,
					title: group.name,
					subtitle: group.schedule.time,
					toneIndex: toneMap.get(group.id) ?? 0,
					selected: isOwn,
					pending: group.id === targetGroupId,
				})
			}
		}
		return result
	}, [groups, toneMap, selectedPerson, targetGroupId])

	const selectPerson = (value: string) => {
		setPersonId(value)
		setTargetGroupId(null)
		setResult(null)
		setError('')
	}

	const pickTarget = (groupId: string) => {
		setTargetGroupId(groupId)
		setResult(null)
		setError('')
	}

	const handleConfirm = () => {
		if (!targetGroup || !selectedPerson) return
		const before = targetGroup[selectedPerson.role]

		startTransition(async () => {
			const outcome = await reassignGroupRoleAction(
				targetGroup.id,
				selectedPerson.role,
				selectedPerson.id,
			)
			if (!outcome.ok) {
				setError(outcome.error)
				return
			}
			setTargetGroupId(null)
			setResult({
				groupName: targetGroup.name,
				meta: groupMeta(targetGroup, selectedPerson),
				before: before.name,
				after: selectedPerson.name,
			})
			router.refresh()
		})
	}

	return (
		<div className={tabStyles.layout}>
			<div className={tabStyles.gridArea}>
				<WeekGrid
					blocks={blocks}
					emptyHint='Нет активных или запланированных групп'
				/>
			</div>

			<aside className={tabStyles.panel}>
				<Select
					label='Сотрудник'
					name='person'
					placeholder='Выберите ментора или саппорта'
					value={personId}
					onChange={selectPerson}
					options={personOptions}
				/>

				{!selectedPerson ? (
					<p className={tabStyles.hint}>
						Выберите ментора или саппорта — увидите его текущие группы (в
						сетке они подсветятся) и список групп, куда его можно перекинуть.
					</p>
				) : (
					<>
						<section className={tabStyles.ownBlock}>
							<span className={tabStyles.sectionLabel}>Сейчас ведёт</span>
							{ownGroups.length === 0 ? (
								<p className={tabStyles.hintSmall}>Пока ни одной группы</p>
							) : (
								<ul className={tabStyles.ownList}>
									{ownGroups.map(group => (
										<li key={group.id}>
											<span className={tabStyles.rowTitle}>{group.name}</span>
											<span className={tabStyles.rowMeta}>
												{groupMeta(group, selectedPerson)}
											</span>
										</li>
									))}
								</ul>
							)}
						</section>

						{error ? <p className={tabStyles.error}>{error}</p> : null}
						{result ? (
							<div className={tabStyles.resultCard}>
								<p className={tabStyles.resultTitle}>Готово</p>
								<p className={tabStyles.confirmTitle}>«{result.groupName}»</p>
								<p className={tabStyles.confirmMeta}>{result.meta}</p>
								<div className={tabStyles.confirmRow}>
									<span className={tabStyles.confirmLabel}>Было</span>
									<span>{result.before}</span>
								</div>
								<div className={tabStyles.confirmRow}>
									<span className={tabStyles.confirmLabel}>Стало</span>
									<span className={tabStyles.confirmNew}>{result.after}</span>
								</div>
							</div>
						) : null}

						{targetGroup ? (
							<div className={tabStyles.confirmCard}>
								<p className={tabStyles.confirmTitle}>«{targetGroup.name}»</p>
								<p className={tabStyles.confirmMeta}>
									{groupMeta(targetGroup, selectedPerson)}
								</p>
								<div className={tabStyles.confirmRow}>
									<span className={tabStyles.confirmLabel}>Сейчас</span>
									<span>{targetGroup[selectedPerson.role].name}</span>
								</div>
								<div className={tabStyles.confirmRow}>
									<span className={tabStyles.confirmLabel}>Поставить</span>
									<span className={tabStyles.confirmNew}>
										{selectedPerson.name}
									</span>
								</div>
								<div className={tabStyles.confirmActions}>
									<Button
										variant='secondary'
										onClick={() => setTargetGroupId(null)}
										disabled={isPending}
									>
										Назад к списку
									</Button>
									<Button onClick={handleConfirm} disabled={isPending}>
										{isPending ? 'Меняем…' : 'Подтвердить'}
									</Button>
								</div>
							</div>
						) : (
							<section className={tabStyles.targetBlock}>
								<span className={tabStyles.sectionLabel}>
									Перекинуть в группу
								</span>
								<ul className={tabStyles.targetList}>
									{targetRows.map(row => (
										<li key={row.group.id}>
											{row.free ? (
												<button
													type='button'
													className={tabStyles.rowFree}
													onClick={() => pickTarget(row.group.id)}
												>
													<span className={tabStyles.rowTitle}>
														{row.group.name}
													</span>
													<span className={tabStyles.rowMeta}>
														{groupMeta(row.group, selectedPerson)}
													</span>
												</button>
											) : (
												<div className={tabStyles.rowBusy}>
													<div className={tabStyles.rowBusyText}>
														<span className={tabStyles.rowTitle}>
															{row.group.name}
														</span>
														<span className={tabStyles.rowMeta}>
															{groupMeta(row.group, selectedPerson)}
														</span>
														<span className={tabStyles.rowConflict}>
															занято — {row.conflictGroupName}
														</span>
													</div>
													<button
														type='button'
														className={tabStyles.swapLink}
														disabled={!row.conflictGroupId}
														onClick={() =>
															row.conflictGroupId &&
															onSwapNeeded({
																groupAId: row.group.id,
																groupBId: row.conflictGroupId,
																role: selectedPerson.role,
															})
														}
													>
														Поменять местами
													</button>
												</div>
											)}
										</li>
									))}
								</ul>
							</section>
						)}
					</>
				)}
			</aside>
		</div>
	)
}
