/** Посещаемость: таймлайн занятий на сегодня + карточки групп. */

import Link from 'next/link'
import type { CSSProperties } from 'react'
import { CheckInButton, type EmployeeCheckInFull } from '@/entities/employee-checkin'
import { GroupStatusBadge, type GroupFull } from '@/entities/group'
import type { TodayAttendanceItem } from '../model/buildTodayAttendanceQueue'
import styles from './AttendanceHub.module.scss'

const WEEK_DAYS = [
	{ key: 'mon', label: 'Пн' },
	{ key: 'tue', label: 'Вт' },
	{ key: 'wed', label: 'Ср' },
	{ key: 'thu', label: 'Чт' },
	{ key: 'fri', label: 'Пт' },
	{ key: 'sat', label: 'Сб' },
	{ key: 'sun', label: 'Вс' },
] as const

/** Средняя явка и число отмеченных уроков по группе */
export type AttendanceGroupStat = {
	attendancePercent: number
	markedLessons: number
}

type AttendanceHubProps = {
	/** /mentor/attendance или /support/attendance */
	basePath: string
	todayItems: TodayAttendanceItem[]
	groups: GroupFull[]
	groupStats?: Record<string, AttendanceGroupStat>
	/** Свой чек-ин («Я на месте») по каждому сегодняшнему уроку, ключ — lessonId */
	myCheckInsByLessonId?: Record<string, EmployeeCheckInFull>
}

function todayLabel(): string {
	const label = new Date().toLocaleDateString('ru-RU', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
	})
	return label.charAt(0).toUpperCase() + label.slice(1)
}

function CheckIcon() {
	return (
		<svg viewBox='0 0 16 16' width='14' height='14' aria-hidden fill='none'>
			<path
				d='M3 8.5L6.5 12L13 4.5'
				stroke='currentColor'
				strokeWidth='2'
				strokeLinecap='round'
				strokeLinejoin='round'
			/>
		</svg>
	)
}

export function AttendanceHub({
	basePath,
	todayItems,
	groups,
	groupStats,
	myCheckInsByLessonId,
}: AttendanceHubProps) {
	const toMarkCount = todayItems.filter(item => !item.marked).length
	const sortedToday = [...todayItems].sort((a, b) =>
		a.timeStart.localeCompare(b.timeStart),
	)

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Посещаемость</h1>
				<p className={styles.today}>{todayLabel()}</p>
			</header>

			<section className={styles.section} aria-labelledby='attendance-today'>
				<div className={styles.sectionHead}>
					<h2 id='attendance-today' className={styles.sectionTitle}>
						Сегодня
					</h2>
					{toMarkCount > 0 ? (
						<span className={styles.sectionCount}>
							{toMarkCount} не отмечено
						</span>
					) : null}
				</div>

				{sortedToday.length === 0 ? (
					<div className={styles.emptyPanel}>
						<p className={styles.emptyTitle}>Занятий на сегодня нет</p>
					</div>
				) : (
					<ol className={styles.timeline}>
						{sortedToday.map(item => (
							<li key={item.lessonId} className={styles.timelineRow}>
								<div className={styles.timeCol}>
									<span className={styles.timeStart}>{item.timeStart}</span>
									<span className={styles.timeEnd}>{item.timeEnd}</span>
								</div>

								<div className={styles.rail} aria-hidden>
									<span
										className={[
											styles.dot,
											item.marked ? styles.dotDone : styles.dotPending,
										].join(' ')}
									/>
								</div>

								<div className={styles.lessonCol}>
									<Link
										href={`${basePath}/${item.groupId}?date=${item.date}`}
										className={[
											styles.lessonCard,
											item.marked ? styles.lessonDone : styles.lessonPending,
										].join(' ')}
									>
										<div className={styles.lessonMain}>
											<h3 className={styles.lessonGroup}>{item.groupName}</h3>
											{item.topic ? (
												<p className={styles.lessonTopic}>{item.topic}</p>
											) : null}
											<p className={styles.lessonMeta}>
												{item.studentCount} студентов
											</p>
										</div>

										{item.marked ? (
											<div className={styles.markedBox}>
												<span className={styles.markedChip}>
													<CheckIcon />
													{item.presentCount}/{item.studentCount}
												</span>
												<span
													className={styles.markedBar}
													style={
														{
															'--fill': `${
																item.studentCount === 0
																	? 0
																	: Math.round(
																			(item.presentCount / item.studentCount) *
																				100,
																		)
															}%`,
														} as CSSProperties
													}
												/>
											</div>
										) : (
											<span className={styles.markAction}>Отметить</span>
										)}
									</Link>

									{myCheckInsByLessonId ? (
										<div className={styles.selfCheckInRow}>
											<CheckInButton
												groupId={item.groupId}
												groupName={item.groupName}
												lessonId={item.lessonId}
												date={item.date}
												scheduledTime={item.timeStart}
												existing={myCheckInsByLessonId[item.lessonId] ?? null}
											/>
										</div>
									) : null}
								</div>
							</li>
						))}
					</ol>
				)}
			</section>

			<section className={styles.section} aria-labelledby='attendance-groups'>
				<div className={styles.sectionHead}>
					<h2 id='attendance-groups' className={styles.sectionTitle}>
						Группы
					</h2>
				</div>

				{groups.length === 0 ? (
					<div className={styles.emptyPanel}>
						<p className={styles.emptyTitle}>Нет назначенных групп</p>
					</div>
				) : (
					<ul className={styles.groupGrid}>
						{groups.map(group => {
							const activeDays = new Set(group.schedule.days)
							const stat = groupStats?.[group.id]

							return (
								<li key={group.id}>
									<Link
										href={`${basePath}/${group.id}`}
										className={styles.groupCard}
									>
										<div className={styles.groupTop}>
											<h3 className={styles.groupName}>{group.name}</h3>
											<GroupStatusBadge status={group.status} />
										</div>

										<div className={styles.dayChips} aria-hidden>
											{WEEK_DAYS.map(day => (
												<span
													key={day.key}
													className={[
														styles.dayChip,
														activeDays.has(day.key)
															? styles.dayChipActive
															: '',
													]
														.filter(Boolean)
														.join(' ')}
												>
													{day.label}
												</span>
											))}
										</div>

										<div className={styles.groupFoot}>
											<span className={styles.groupTime}>
												{group.schedule.time}
											</span>
											<span className={styles.groupStudents}>
												{
													group.students.filter(
														student => student.status === 'active',
													).length
												}{' '}
												студ.
											</span>
											{stat && stat.markedLessons > 0 ? (
												<span className={styles.groupPercent}>
													явка {stat.attendancePercent}%
												</span>
											) : null}
										</div>

										{stat && stat.markedLessons > 0 ? (
											<span
												className={styles.groupBar}
												aria-hidden
												style={
													{
														'--fill': `${stat.attendancePercent}%`,
													} as CSSProperties
												}
											/>
										) : null}
									</Link>
								</li>
							)
						})}
					</ul>
				)}
			</section>
		</div>
	)
}
