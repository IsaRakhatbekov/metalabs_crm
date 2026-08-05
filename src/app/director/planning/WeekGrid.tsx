'use client'

/**
 * Визуальная неделя: 7 колонок дней × часы, блоки — по минутам расписания
 * группы (через parseScheduleRange). Общий компонент для всех вкладок
 * планирования — вкладки различаются только тем, какие блоки передают.
 */

import styles from './WeekGrid.module.scss'

export type WeekGridBlock = {
	id: string
	day: string
	startMinutes: number
	endMinutes: number
	title: string
	subtitle?: string
	toneIndex: number
	selected?: boolean
	/** Кандидат на перемещение — выбран в списке, но ещё не подтверждён. */
	pending?: boolean
	/** Занято, но не кликабельно — для справочных наложений (ментор/саппорт в плане аудиторий). */
	muted?: boolean
	onClick?: () => void
}

type WeekGridProps = {
	minHour?: number
	maxHour?: number
	blocks: WeekGridBlock[]
	emptyHint?: string
	compact?: boolean
}

const DAY_OPTIONS = [
	{ value: 'mon', label: 'Пн' },
	{ value: 'tue', label: 'Вт' },
	{ value: 'wed', label: 'Ср' },
	{ value: 'thu', label: 'Чт' },
	{ value: 'fri', label: 'Пт' },
	{ value: 'sat', label: 'Сб' },
	{ value: 'sun', label: 'Вс' },
] as const

const TONE_CLASSES = [
	styles.tone0,
	styles.tone1,
	styles.tone2,
	styles.tone3,
	styles.tone4,
]

export function WeekGrid({
	minHour = 8,
	maxHour = 21,
	blocks,
	emptyHint,
	compact = false,
}: WeekGridProps) {
	const totalMinutes = (maxHour - minHour + 1) * 60
	const hours = Array.from(
		{ length: maxHour - minHour + 1 },
		(_, index) => minHour + index,
	)

	const blocksByDay = new Map<string, WeekGridBlock[]>()
	for (const day of DAY_OPTIONS) blocksByDay.set(day.value, [])
	for (const block of blocks) {
		blocksByDay.get(block.day)?.push(block)
	}

	return (
		<div
			className={[styles.grid, compact ? styles.gridCompact : '']
				.filter(Boolean)
				.join(' ')}
		>
			<div className={styles.gutter}>
				<div className={styles.gutterHead} />
				{hours.map(hour => (
					<div key={hour} className={styles.hourLabel}>
						{String(hour).padStart(2, '0')}:00
					</div>
				))}
			</div>

			{DAY_OPTIONS.map(day => (
				<div key={day.value} className={styles.dayColumn}>
					<div className={styles.dayHead}>{day.label}</div>
					<div className={styles.dayBody}>
						{hours.map(hour => (
							<div key={hour} className={styles.hourCell} />
						))}
						{(blocksByDay.get(day.value) ?? []).map(block => {
							const top =
								((block.startMinutes - minHour * 60) / totalMinutes) * 100
							const height =
								((block.endMinutes - block.startMinutes) / totalMinutes) * 100
							const toneClass = TONE_CLASSES[block.toneIndex % TONE_CLASSES.length]

							return (
								<button
									key={block.id}
									type='button'
									className={[
										styles.block,
										toneClass,
										block.selected ? styles.blockSelected : '',
										block.pending ? styles.blockPending : '',
										block.muted ? styles.blockMuted : '',
										block.onClick ? styles.blockClickable : '',
									]
										.filter(Boolean)
										.join(' ')}
									style={{ top: `${top}%`, height: `${height}%` }}
									onClick={block.onClick}
									disabled={!block.onClick}
									title={`${block.title}${block.subtitle ? ' · ' + block.subtitle : ''}`}
								>
									<span className={styles.blockTitle}>{block.title}</span>
									{block.subtitle ? (
										<span className={styles.blockSubtitle}>
											{block.subtitle}
										</span>
									) : null}
								</button>
							)
						})}
					</div>
				</div>
			))}

			{blocks.length === 0 && emptyHint ? (
				<p className={styles.emptyHint}>{emptyHint}</p>
			) : null}
		</div>
	)
}
