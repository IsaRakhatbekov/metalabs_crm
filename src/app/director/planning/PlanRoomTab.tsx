'use client'

/**
 * Справочный режим: где есть свободные окна под новую группу.
 * Только просмотр — само создание группы всё ещё через форму менеджера.
 */

import { useMemo, useState } from 'react'
import type { ClassroomFull } from '@/entities/classroom'
import { buildGroupToneMap } from '@/entities/calendar'
import type { EmployeeFull } from '@/entities/employee'
import { type GroupFull, parseScheduleRange } from '@/entities/group'
import { Select } from '@/shared/ui/Select'
import styles from './PlanRoomTab.module.scss'
import { WeekGrid, type WeekGridBlock } from './WeekGrid'

type PlanRoomTabProps = {
	groups: GroupFull[]
	mentors: EmployeeFull[]
	supports: EmployeeFull[]
	classrooms: ClassroomFull[]
}

export function PlanRoomTab({
	groups,
	mentors,
	supports,
	classrooms,
}: PlanRoomTabProps) {
	const [classroomId, setClassroomId] = useState('')
	const [mentorId, setMentorId] = useState('')
	const [supportId, setSupportId] = useState('')

	const toneMap = useMemo(
		() =>
			buildGroupToneMap(
				groups.map(group => ({ groupId: group.id, groupName: group.name })),
			),
		[groups],
	)

	const buildBlocks = (predicate: (group: GroupFull) => boolean) => {
		const result: WeekGridBlock[] = []
		for (const group of groups) {
			if (!predicate(group)) continue
			const range = parseScheduleRange(group.schedule.time)
			if (!range) continue
			for (const day of group.schedule.days) {
				result.push({
					id: `${group.id}-${day}`,
					day,
					startMinutes: range.start,
					endMinutes: range.end,
					title: group.name,
					subtitle: group.schedule.time,
					toneIndex: toneMap.get(group.id) ?? 0,
				})
			}
		}
		return result
	}

	const classroomOptions = classrooms.map(room => ({
		value: room.id,
		label: room.name,
	}))
	const mentorOptions = mentors
		.slice()
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
		.map(employee => ({ value: employee.id, label: employee.fullName }))
	const supportOptions = supports
		.slice()
		.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ru'))
		.map(employee => ({ value: employee.id, label: employee.fullName }))

	const roomBlocks = classroomId
		? buildBlocks(group => group.classroomId === classroomId)
		: []
	const mentorBlocks = mentorId
		? buildBlocks(group => group.mentor.id === mentorId)
		: []
	const supportBlocks = supportId
		? buildBlocks(group => group.support.id === supportId)
		: []

	return (
		<div className={styles.layout}>
			<div className={styles.filters}>
				<Select
					label='Аудитория'
					name='classroom'
					placeholder='Выберите аудиторию'
					value={classroomId}
					onChange={setClassroomId}
					options={classroomOptions}
				/>
				<Select
					label='Ментор (опционально)'
					name='mentor'
					placeholder='Не важно'
					value={mentorId}
					onChange={setMentorId}
					options={mentorOptions}
				/>
				<Select
					label='Саппорт (опционально)'
					name='support'
					placeholder='Не важно'
					value={supportId}
					onChange={setSupportId}
					options={supportOptions}
				/>
			</div>

			{!classroomId ? (
				<p className={styles.hint}>
					Выберите аудиторию — покажем, когда она занята. Добавьте ментора и
					саппорта, чтобы сразу увидеть их занятость на этой же неделе и
					найти общее свободное окно.
				</p>
			) : (
				<div className={styles.stack}>
					<div className={styles.lens}>
						<span className={styles.lensLabel}>Аудитория</span>
						<WeekGrid blocks={roomBlocks} compact emptyHint='Свободна всю неделю' />
					</div>
					{mentorId ? (
						<div className={styles.lens}>
							<span className={styles.lensLabel}>Ментор</span>
							<WeekGrid
								blocks={mentorBlocks}
								compact
								emptyHint='Свободен всю неделю'
							/>
						</div>
					) : null}
					{supportId ? (
						<div className={styles.lens}>
							<span className={styles.lensLabel}>Саппорт</span>
							<WeekGrid
								blocks={supportBlocks}
								compact
								emptyHint='Свободен(на) всю неделю'
							/>
						</div>
					) : null}
				</div>
			)}
		</div>
	)
}
