/** Клиент: список уроков + фильтр по статусу ДЗ и статистика справа. */

'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
	LessonCard,
	type LessonCardHomeworkStatus,
	type LessonFull,
} from '@/entities/lesson'
import { DeadlineIcon } from '@/shared/ui/icons'
import { StudentLessonsStats, type LessonsHwFilter } from './StudentLessonsStats'
import styles from './page.module.scss'

export type LessonListItem = {
	lesson: LessonFull
	/** Номер урока по порядку курса (1 = первый прошедший). */
	number: number
	homeworkDueAt: string | null
	homeworkStatus: LessonCardHomeworkStatus | null
	/** Ключ фильтра для клика по статистике. */
	filterKey: Exclude<LessonsHwFilter, 'all'> | 'none'
}

type StudentLessonsClientProps = {
	studentId: string
	today: string
	items: LessonListItem[]
	todoCount: number
	overdueCount: number
	returnedCount: number
	reviewCount: number
	acceptedCount: number
	homeworkTotal: number
	attendancePercent: number
	presentCount: number
	pastCount: number
	upcomingCount: number
	attendanceTrendLabels: string[]
	attendanceTrendValues: number[]
	nearestDeadline: string | null
}

const FILTER_HINT: Record<LessonsHwFilter, string> = {
	all: 'уроков в группе',
	todo: 'нужно сдать',
	overdue: 'просрочено',
	returned: 'вернули на доработку',
	done: 'отправлено / проверено',
}

export function StudentLessonsClient({
	studentId,
	today,
	items,
	todoCount,
	overdueCount,
	returnedCount,
	reviewCount,
	acceptedCount,
	homeworkTotal,
	attendancePercent,
	presentCount,
	pastCount,
	upcomingCount,
	attendanceTrendLabels,
	attendanceTrendValues,
	nearestDeadline,
}: StudentLessonsClientProps) {
	const [filter, setFilter] = useState<LessonsHwFilter>('all')

	const filteredItems = useMemo(() => {
		if (filter === 'all') return items
		return items.filter(item => item.filterKey === filter)
	}, [filter, items])

	function handleFilterChange(next: LessonsHwFilter) {
		setFilter(prev => (prev === next ? 'all' : next))
	}

	return (
		<div className={styles.layout}>
			<section className={styles.board} aria-label='Список уроков'>
				<div className={styles.boardHead}>
					<div>
						<h2 className={styles.boardTitle}>Доска уроков</h2>
						<p className={styles.boardHint}>
							{filteredItems.length} {FILTER_HINT[filter]}
						</p>
					</div>
					{filter !== 'all' ? (
						<button
							type='button'
							className={styles.clearFilter}
							onClick={() => setFilter('all')}
						>
							Сбросить фильтр
						</button>
					) : null}
				</div>

				{filteredItems.length === 0 ? (
					<p className={styles.empty}>
						{filter === 'all'
							? 'Пока нет уроков'
							: 'Нет уроков с таким статусом ДЗ'}
					</p>
				) : (
					<div className={styles.listScrollWrap}>
						<div className={styles.listScroll}>
							<div className={styles.tableHead} aria-hidden>
								<span>Урок</span>
								<span className={styles.tableHeadIcon}>
									<DeadlineIcon size={13} />
									Дедлайн
								</span>
								<span>Статус ДЗ</span>
							</div>
							<ul className={styles.list}>
								{filteredItems.map(item => (
									<li key={item.lesson.id}>
										<Link
											href={`/student/lessons/${item.lesson.id}`}
											className={styles.cardLink}
										>
											<LessonCard
												lesson={item.lesson}
												studentId={studentId}
												number={item.number}
												today={today}
												homeworkDueAt={item.homeworkDueAt}
												homeworkStatus={item.homeworkStatus}
											/>
										</Link>
									</li>
								))}
							</ul>
						</div>
					</div>
				)}
				{filteredItems.length > 0 ? (
					<div className={styles.listEdgeFade} aria-hidden />
				) : null}
			</section>

			<StudentLessonsStats
				filter={filter}
				onFilterChange={handleFilterChange}
				todoCount={todoCount}
				overdueCount={overdueCount}
				returnedCount={returnedCount}
				reviewCount={reviewCount}
				acceptedCount={acceptedCount}
				homeworkTotal={homeworkTotal}
				attendancePercent={attendancePercent}
				presentCount={presentCount}
				pastCount={pastCount}
				upcomingCount={upcomingCount}
				attendanceTrendLabels={attendanceTrendLabels}
				attendanceTrendValues={attendanceTrendValues}
				nearestDeadline={nearestDeadline}
			/>
		</div>
	)
}
