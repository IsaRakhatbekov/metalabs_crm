'use client'

/** Явный своп: две группы + роль → превью замены с обеих сторон + подтверждение. */

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, useTransition } from 'react'
import {
	collectScheduleConflicts,
	formatScheduleConflict,
	type GroupFull,
} from '@/entities/group'
import { Button } from '@/shared/ui/Button'
import { Select } from '@/shared/ui/Select'
import type { SwapPrefill } from './PlanningBoard'
import { swapGroupRolesAction } from './swapGroupRolesAction'
import type { GroupRole } from './groupRolePatch'
import styles from './SwapTab.module.scss'

type SwapTabProps = {
	groups: GroupFull[]
	prefill: SwapPrefill | null
	onPrefillConsumed: () => void
}

const ROLE_OPTIONS = [
	{ value: 'mentor', label: 'Ментор' },
	{ value: 'support', label: 'Саппорт' },
]

export function SwapTab({ groups, prefill, onPrefillConsumed }: SwapTabProps) {
	const router = useRouter()
	const [groupAId, setGroupAId] = useState('')
	const [groupBId, setGroupBId] = useState('')
	const [role, setRole] = useState<GroupRole>('mentor')
	const [isPending, startTransition] = useTransition()
	const [actionError, setActionError] = useState('')
	const [successNote, setSuccessNote] = useState('')

	useEffect(() => {
		if (!prefill) return
		setGroupAId(prefill.groupAId)
		setGroupBId(prefill.groupBId)
		setRole(prefill.role)
		setActionError('')
		setSuccessNote('')
		onPrefillConsumed()
	}, [prefill, onPrefillConsumed])

	const groupOptions = useMemo(
		() =>
			groups
				.slice()
				.sort((a, b) => a.name.localeCompare(b.name, 'ru'))
				.map(group => ({ value: group.id, label: group.name })),
		[groups],
	)

	const groupA = groups.find(group => group.id === groupAId) ?? null
	const groupB = groups.find(group => group.id === groupBId) ?? null
	const sameGroup = Boolean(groupAId) && groupAId === groupBId

	const currentA = groupA?.[role] ?? null
	const currentB = groupB?.[role] ?? null

	const conflictsForA = useMemo(() => {
		if (!groupA || !groupB || !currentB || currentB.id === 'unassigned') {
			return []
		}
		return collectScheduleConflicts(groups, {
			classroomId: null,
			mentorId: role === 'mentor' ? currentB.id : 'unassigned',
			supportId: role === 'support' ? currentB.id : 'unassigned',
			schedule: groupA.schedule,
			excludeGroupIds: [groupA.id, groupB.id],
		})
	}, [groups, groupA, groupB, currentB, role])

	const conflictsForB = useMemo(() => {
		if (!groupA || !groupB || !currentA || currentA.id === 'unassigned') {
			return []
		}
		return collectScheduleConflicts(groups, {
			classroomId: null,
			mentorId: role === 'mentor' ? currentA.id : 'unassigned',
			supportId: role === 'support' ? currentA.id : 'unassigned',
			schedule: groupB.schedule,
			excludeGroupIds: [groupA.id, groupB.id],
		})
	}, [groups, groupA, groupB, currentA, role])

	const conflicts = [...conflictsForA, ...conflictsForB]
	const canConfirm =
		Boolean(groupA) && Boolean(groupB) && !sameGroup && conflicts.length === 0

	const handleConfirm = () => {
		if (!groupA || !groupB) return
		setActionError('')
		setSuccessNote('')
		startTransition(async () => {
			const result = await swapGroupRolesAction(groupA.id, groupB.id, role)
			if (!result.ok) {
				setActionError(result.error)
				return
			}
			setSuccessNote('Поменяли местами')
			router.refresh()
		})
	}

	return (
		<div className={styles.layout}>
			<div className={styles.form}>
				<Select
					label='Роль'
					name='role'
					value={role}
					onChange={value => setRole(value as GroupRole)}
					options={ROLE_OPTIONS}
				/>
				<Select
					label='Группа A'
					name='groupA'
					placeholder='Выберите группу'
					value={groupAId}
					onChange={setGroupAId}
					options={groupOptions}
				/>
				<Select
					label='Группа B'
					name='groupB'
					placeholder='Выберите группу'
					value={groupBId}
					onChange={setGroupBId}
					options={groupOptions}
					error={sameGroup ? 'Выберите две разные группы' : undefined}
				/>
			</div>

			{groupA && groupB && !sameGroup ? (
				<div className={styles.preview}>
					<div className={styles.previewCard}>
						<span className={styles.previewName}>
							{currentA?.name ?? 'Не назначен'}
						</span>
						<span className={styles.previewRoute}>
							{groupA.name} → {groupB.name}
						</span>
					</div>
					<div className={styles.previewCard}>
						<span className={styles.previewName}>
							{currentB?.name ?? 'Не назначен'}
						</span>
						<span className={styles.previewRoute}>
							{groupB.name} → {groupA.name}
						</span>
					</div>
				</div>
			) : null}

			{conflicts.length > 0 ? (
				<ul className={styles.conflictList}>
					{conflicts.map((conflict, index) => (
						<li key={index}>{formatScheduleConflict(conflict)}</li>
					))}
				</ul>
			) : null}

			{actionError ? <p className={styles.error}>{actionError}</p> : null}
			{successNote ? <p className={styles.success}>{successNote}</p> : null}

			<Button onClick={handleConfirm} disabled={!canConfirm || isPending}>
				{isPending ? 'Меняем местами…' : 'Поменять местами'}
			</Button>
		</div>
	)
}
