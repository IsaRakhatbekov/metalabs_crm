'use client'

/** Директорское планирование: перекинуть сотрудника, поменять местами, план под новую группу. */

import { useEffect, useState } from 'react'
import type { ClassroomFull } from '@/entities/classroom'
import type { EmployeeFull } from '@/entities/employee'
import type { GroupFull } from '@/entities/group'
import { PlanRoomTab } from './PlanRoomTab'
import { ReassignTab } from './ReassignTab'
import styles from './page.module.scss'
import { SwapTab } from './SwapTab'
import type { GroupRole } from './groupRolePatch'

type PlanningBoardProps = {
	groups: GroupFull[]
	mentors: EmployeeFull[]
	supports: EmployeeFull[]
	classrooms: ClassroomFull[]
}

type Tab = 'reassign' | 'swap' | 'plan'

const TABS: { id: Tab; label: string }[] = [
	{ id: 'reassign', label: 'Перекинуть сотрудника' },
	{ id: 'swap', label: 'Поменять местами' },
	{ id: 'plan', label: 'План под новую группу' },
]

export type SwapPrefill = {
	groupAId: string
	groupBId: string
	role: GroupRole
}

export function PlanningBoard({
	groups: initialGroups,
	mentors,
	supports,
	classrooms,
}: PlanningBoardProps) {
	const [tab, setTab] = useState<Tab>('reassign')
	const [groups, setGroups] = useState(initialGroups)
	const [swapPrefill, setSwapPrefill] = useState<SwapPrefill | null>(null)

	useEffect(() => {
		setGroups(initialGroups)
	}, [initialGroups])

	const jumpToSwap = (prefill: SwapPrefill) => {
		setSwapPrefill(prefill)
		setTab('swap')
	}

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Планирование</h1>
				<p className={styles.subtitle}>
					Кого куда, в какое время и в какую аудиторию можно перекинуть — на
					основе занятости менторов, саппортов и аудиторий по всем группам.
				</p>
			</header>

			<div className={styles.tabs} role='tablist'>
				{TABS.map(item => (
					<button
						key={item.id}
						type='button'
						role='tab'
						aria-selected={tab === item.id}
						className={[styles.tab, tab === item.id ? styles.tabActive : '']
							.filter(Boolean)
							.join(' ')}
						onClick={() => setTab(item.id)}
					>
						{item.label}
					</button>
				))}
			</div>

			{tab === 'reassign' ? (
				<ReassignTab
					groups={groups}
					mentors={mentors}
					supports={supports}
					classrooms={classrooms}
					onSwapNeeded={jumpToSwap}
				/>
			) : null}

			{tab === 'swap' ? (
				<SwapTab
					groups={groups}
					prefill={swapPrefill}
					onPrefillConsumed={() => setSwapPrefill(null)}
				/>
			) : null}

			{tab === 'plan' ? (
				<PlanRoomTab
					groups={groups}
					mentors={mentors}
					supports={supports}
					classrooms={classrooms}
				/>
			) : null}
		</section>
	)
}
