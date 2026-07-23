/** Список посещаемости: Сегодня (отметить) + все группы. */

import Link from 'next/link'
import { GroupStatusBadge, type GroupFull } from '@/entities/group'
import type { TodayAttendanceItem } from '../model/buildTodayAttendanceQueue'
import styles from './AttendanceHub.module.scss'

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

type AttendanceHubProps = {
	/** /mentor/attendance или /support/attendance */
	basePath: string
	todayItems: TodayAttendanceItem[]
	groups: GroupFull[]
}

export function AttendanceHub({
	basePath,
	todayItems,
	groups,
}: AttendanceHubProps) {
	const toMark = todayItems.filter(item => !item.marked)
	const markedToday = todayItems.filter(item => item.marked)

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Посещаемость</h1>
			</header>

			<section className={styles.section} aria-labelledby='attendance-today'>
				<div className={styles.sectionHead}>
					<h2 id='attendance-today' className={styles.sectionTitle}>
						Сегодня
					</h2>
					{toMark.length > 0 ? (
						<span className={styles.sectionCount}>{toMark.length}</span>
					) : null}
				</div>

				{todayItems.length === 0 ? (
					<p className={styles.emptyInline}>Занятий на сегодня нет</p>
				) : toMark.length === 0 ? (
					<>
						<p className={styles.emptyInline}>
							Все занятия на сегодня отмечены
						</p>
						<ul className={styles.markedList}>
							{markedToday.map(item => (
								<li key={item.lessonId}>
									<Link
										href={`${basePath}/${item.groupId}?date=${item.date}`}
										className={styles.markedLink}
									>
										<span className={styles.markedTime}>
											{item.timeStart}–{item.timeEnd}
										</span>
										<span className={styles.markedName}>{item.groupName}</span>
										<span className={styles.markedStatus}>
											{item.presentCount}/{item.studentCount}
										</span>
									</Link>
								</li>
							))}
						</ul>
					</>
				) : (
					<ul className={styles.list}>
						{toMark.map(item => (
							<li key={item.lessonId}>
								<Link
									href={`${basePath}/${item.groupId}?date=${item.date}`}
									className={styles.cardLink}
								>
									<article className={`${styles.card} ${styles.todayCard}`}>
										<div className={styles.cardMain}>
											<p className={styles.time}>
												{item.timeStart}–{item.timeEnd}
											</p>
											<h3 className={styles.groupName}>{item.groupName}</h3>
											{item.topic ? (
												<p className={styles.topic}>{item.topic}</p>
											) : null}
											<p className={styles.meta}>
												{item.studentCount} студентов · не отмечено
											</p>
										</div>
										<span className={styles.action}>Отметить</span>
									</article>
								</Link>
							</li>
						))}
					</ul>
				)}

				{markedToday.length > 0 && toMark.length > 0 ? (
					<ul className={styles.markedList}>
						{markedToday.map(item => (
							<li key={item.lessonId}>
								<Link
									href={`${basePath}/${item.groupId}?date=${item.date}`}
									className={styles.markedLink}
								>
									<span className={styles.markedTime}>
										{item.timeStart}–{item.timeEnd}
									</span>
									<span className={styles.markedName}>{item.groupName}</span>
									<span className={styles.markedStatus}>
										{item.presentCount}/{item.studentCount}
									</span>
								</Link>
							</li>
						))}
					</ul>
				) : null}
			</section>

			<section className={styles.section} aria-labelledby='attendance-groups'>
				<div className={styles.sectionHead}>
					<h2 id='attendance-groups' className={styles.sectionTitle}>
						Группы
					</h2>
				</div>

				{groups.length === 0 ? (
					<p className={styles.empty}>Нет назначенных групп</p>
				) : (
					<ul className={styles.list}>
						{groups.map(group => {
							const scheduleDays = group.schedule.days
								.map(day => DAY_LABEL[day] ?? day)
								.join(', ')

							return (
								<li key={group.id}>
									<Link
										href={`${basePath}/${group.id}`}
										className={styles.cardLink}
									>
										<article className={styles.card}>
											<GroupStatusBadge status={group.status} />
											<h3 className={styles.groupName}>{group.name}</h3>
											<p className={styles.topic}>
												{scheduleDays} · {group.schedule.time}
											</p>
											<p className={styles.meta}>
												{group.students.length} студентов
											</p>
										</article>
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
