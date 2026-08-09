import type { GroupFull } from '../model/types'
import { GroupCodeChip } from './GroupCodeChip'
import { GroupStatusBadge } from './GroupStatusBadge'
import styles from './GroupCard.module.scss'

type GroupCardProps = {
	group: GroupFull
	/** Название аудитории — подмешивается сверху из entities/classroom */
	classroomName?: string | null
}

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

const PALETTES = ['lavender', 'sky', 'peach', 'mint', 'rose'] as const

function getInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean)
	if (parts.length === 0) return '?'
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
	return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
}

function pickPalette(id: string): (typeof PALETTES)[number] {
	let hash = 0
	for (let i = 0; i < id.length; i += 1) {
		hash = (hash + id.charCodeAt(i) * (i + 1)) % PALETTES.length
	}
	return PALETTES[hash] ?? 'lavender'
}

function studentsLabel(count: number): string {
	const mod10 = count % 10
	const mod100 = count % 100
	if (mod10 === 1 && mod100 !== 11) return `${count} студент`
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return `${count} студента`
	}
	return `${count} студентов`
}

export function GroupCard({ group, classroomName }: GroupCardProps) {
	const palette = pickPalette(group.id)
	const activeStudents = group.students.filter(
		student => student.status === 'active',
	)
	const people = [group.mentor, group.support, ...activeStudents]
	const visiblePeople = people.slice(0, 3)
	const extraCount = Math.max(0, people.length - visiblePeople.length)

	return (
		<article className={[styles.card, styles[palette]].join(' ')}>
			<div className={styles.top}>
				<GroupStatusBadge status={group.status} />
				<GroupCodeChip code={group.code} />
			</div>

			<div>
				<h2 className={styles.name}>{group.name}</h2>
				<p className={styles.schedule}>
					{group.schedule.days.map(day => DAY_LABEL[day] ?? day).join(', ')} ·{' '}
					{group.schedule.time}
					{group.format === 'online'
						? ' · Онлайн'
						: classroomName
							? ` · ${classroomName}`
							: null}
				</p>
			</div>

			<div className={styles.footer}>
				<div className={styles.avatars} aria-hidden>
					{visiblePeople.map(person => (
						<span key={person.id} className={styles.avatar} title={person.name}>
							{getInitials(person.name)}
						</span>
					))}
					{extraCount > 0 ? (
						<span className={styles.avatarMore}>+{extraCount}</span>
					) : null}
				</div>
				<span className={styles.count}>{studentsLabel(activeStudents.length)}</span>
			</div>
		</article>
	)
}
