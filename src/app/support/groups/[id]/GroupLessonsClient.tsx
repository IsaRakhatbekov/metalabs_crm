/** Блок уроков группы: список + создание урока. */

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { type LessonFull } from '@/entities/lesson'
import { Button } from '@/shared/ui/Button'
import { PlusIcon } from '@/shared/ui/icons'
import { CreateLessonForm } from './CreateLessonForm'
import styles from './page.module.scss'

type GroupLessonsClientProps = {
	groupId: string
	defaultTimeStart: string
	defaultTimeEnd: string
	initialLessons: LessonFull[]
	/** lessonId → сколько сдач на проверке */
	onReviewByLessonId: Record<string, number>
}

/** createdAt: YYYY-MM-DDTHH:mm:ss → 19.07.2026, 16:01 */
function formatCreatedAt(value: string): string {
	const [datePart, timePart = ''] = value.split('T')
	const [year, month, day] = (datePart ?? '').split('-')
	if (!year || !month || !day) return value

	const time = timePart.slice(0, 5)
	return time
		? `${day}.${month}.${year}, ${time}`
		: `${day}.${month}.${year}`
}

/** N = число сдач студентов со статусом on_review по уроку. */
function formatAssignmentsToReview(count: number): string {
	const mod10 = count % 10
	const mod100 = count % 100

	if (mod10 === 1 && mod100 !== 11) {
		return `${count} задание на проверку`
	}

	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return `${count} задания на проверку`
	}

	return `${count} заданий на проверку`
}

/**
 * Порядок курса: lesson-1, lesson-2, … затем новые (id с Date.now()).
 * Не сортируем по date занятия — иначе урок «на сегодня» уезжает в середину.
 * В UI reverse — последние сверху.
 */
function lessonOrderKey(lesson: LessonFull): number {
	const match = lesson.id.match(/-lesson-(\d+)$/)
	if (!match) return Number.MAX_SAFE_INTEGER
	return Number(match[1])
}

function compareLessonsCourseOrder(a: LessonFull, b: LessonFull) {
	const byKey = lessonOrderKey(a) - lessonOrderKey(b)
	if (byKey !== 0) return byKey
	return a.createdAt.localeCompare(b.createdAt)
}

export function GroupLessonsClient({
	groupId,
	defaultTimeStart,
	defaultTimeEnd,
	initialLessons,
	onReviewByLessonId,
}: GroupLessonsClientProps) {
	const router = useRouter()
	const listRef = useRef<HTMLUListElement>(null)
	const [showScrollTop, setShowScrollTop] = useState(false)
	const [lessons, setLessons] = useState(
		[...initialLessons].sort(compareLessonsCourseOrder),
	)
	const [isCreating, setIsCreating] = useState(false)

	useEffect(() => {
		const list = listRef.current
		if (!list) return

		const onScroll = () => {
			setShowScrollTop(list.scrollTop > 100)
		}

		onScroll()
		list.addEventListener('scroll', onScroll, { passive: true })
		return () => list.removeEventListener('scroll', onScroll)
	}, [lessons.length, isCreating])

	/** Свежесозданные сверху. */
	const displayLessons = [...lessons].reverse()
	const numberById = new Map(
		lessons.map((lesson, index) => [lesson.id, index + 1]),
	)

	return (
		<div className={styles.lessonsBlock}>
			<div className={styles.studentsHeader}>
				<h2 className={styles.studentsTitle}>Уроки</h2>
				<div className={styles.lessonsHeaderActions}>
					<span className={styles.studentsCount}>{lessons.length}</span>
					{!isCreating ? (
						<Button onClick={() => setIsCreating(true)}>
							Создать урок
							<PlusIcon size={16} />
						</Button>
					) : null}
				</div>
			</div>

			{isCreating ? (
				<CreateLessonForm
					groupId={groupId}
					defaultTimeStart={defaultTimeStart}
					defaultTimeEnd={defaultTimeEnd}
					onCancel={() => setIsCreating(false)}
					onCreated={created => {
						setLessons(prev =>
							[...prev, created].sort(compareLessonsCourseOrder),
						)
						setIsCreating(false)
						router.refresh()
					}}
				/>
			) : null}

			{lessons.length === 0 && !isCreating ? (
				<p className={styles.emptyText}>Уроков пока нет</p>
			) : null}

			{lessons.length > 0 ? (
				<div className={styles.lessonsListWrap}>
					<ul ref={listRef} className={styles.lessonsList}>
						{displayLessons.map(lesson => {
							const onReview = onReviewByLessonId[lesson.id] ?? 0
							const number = numberById.get(lesson.id) ?? 0

							return (
								<li key={lesson.id}>
									<Link
										href={`/support/groups/${groupId}/lessons/${lesson.id}`}
										className={styles.lessonLink}
									>
										<span className={styles.lessonLeft}>
											<span className={styles.lessonNumber}>
												{String(number).padStart(2, '0')}
											</span>
											<span className={styles.lessonBody}>
												<span className={styles.lessonTopic}>
													{lesson.topic}
												</span>
												<span className={styles.lessonTime}>
													{lesson.timeStart}–{lesson.timeEnd}
												</span>
											</span>
										</span>
										<span className={styles.lessonCenter}>
											{onReview > 0 ? (
												<span className={styles.lessonBadge}>
													{formatAssignmentsToReview(onReview)}
												</span>
											) : null}
										</span>
										<span className={styles.lessonCreated}>
											Создан {formatCreatedAt(lesson.createdAt)}
										</span>
									</Link>
								</li>
							)
						})}
					</ul>

					{showScrollTop ? (
						<button
							type='button'
							className={styles.lessonsScrollTop}
							aria-label='Наверх списка'
							onClick={() => {
								listRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
							}}
						>
							<svg viewBox='0 0 20 20' fill='none' aria-hidden>
								<path
									d='M10 4.5v11M5.5 9 10 4.5 14.5 9'
									stroke='currentColor'
									strokeWidth='2'
									strokeLinecap='round'
									strokeLinejoin='round'
								/>
							</svg>
						</button>
					) : null}
				</div>
			) : null}
		</div>
	)
}
