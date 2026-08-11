/** Общая деталка группы: hero, график, таблица студентов. */

import type { ReactNode } from 'react'
import { BackLink } from '@/shared/ui/BackLink'
import { buildGroupRating } from '../../model/buildGroupRating'
import type { GroupStudentRow } from '../../model/buildGroupStudentRows'
import type { GroupMonthLessonPoint } from '../../model/calcGroupStats'
import {
	formatGroupDisplayDate,
	formatGroupScheduleDays,
} from '../../model/formatGroupDisplay'
import { formatGroupPrice } from '../../model/formatGroupPrice'
import type { GroupFull } from '../../model/types'
import { GroupRatingTable } from '../GroupRatingTable'
import { GroupStatusBadge } from '../GroupStatusBadge'
import { CopyGroupCode } from './CopyGroupCode'
import { CourseProgressPie } from './CourseProgressPie'
import styles from './GroupDetail.module.scss'
import { GroupMonthCharts } from './GroupMonthCharts'
import { GroupStudentsTable } from './GroupStudentsTable'

export type GroupDetailViewProps = {
	group: GroupFull
	/** Название аудитории; null/undefined — не показывать */
	classroomName?: string | null
	studentsCount: number
	courseProgress: number
	/** Сколько уроков уже фактически прошло — для точных цифр в центре графика прогресса. */
	conductedLessonsCount: number
	backHref: string
	studentsBasePath: string
	monthLabel: string
	monthPoints: GroupMonthLessonPoint[]
	studentRows: GroupStudentRow[]
	/** Кнопки справа от кода (edit/delete у менеджера). */
	headerActions?: ReactNode
	/** Показывать блок «Оплата в месяц» и колонку оплаты в таблице — по умолчанию да, у ментора/саппорта скрываем. */
	showPayments?: boolean
	/** Действие справа от суммы «Оплата в месяц» (директор/менеджер). */
	priceActions?: ReactNode
	/** Контент между графиком и студентами (уроки у ментора/саппорта). */
	betweenChartsAndStudents?: ReactNode
	/** Контент после таблицы студентов. */
	footer?: ReactNode
}

export function GroupDetailView({
	group,
	classroomName,
	studentsCount,
	courseProgress,
	conductedLessonsCount,
	backHref,
	studentsBasePath,
	monthLabel,
	monthPoints,
	studentRows,
	headerActions,
	showPayments = true,
	priceActions,
	betweenChartsAndStudents,
	footer,
}: GroupDetailViewProps) {
	const scheduleDays = formatGroupScheduleDays(group.schedule.days)
	const rating = buildGroupRating(studentRows)

	return (
		<section className={styles.section}>
			<BackLink href={backHref}>К списку групп</BackLink>

			<header className={styles.hero}>
				<div className={styles.heroMain}>
					<div className={styles.heroTop}>
						<div className={styles.heroTitleBlock}>
							<h1 className={styles.title}>{group.name}</h1>
							{group.format === 'online' ? (
								<span className={styles.classroom}>Онлайн</span>
							) : classroomName ? (
								<span className={styles.classroom}>
									Аудитория: {classroomName}
								</span>
							) : null}
							<GroupStatusBadge status={group.status} />
						</div>

						<div className={styles.heroAside}>
							<CopyGroupCode code={group.code} />
							{headerActions}
						</div>
					</div>

					<div className={styles.metaLayout}>
						<div className={styles.metaColumn}>
							<div className={styles.metaCard}>
								<div className={styles.metaDatesRow}>
									<div className={styles.metaField}>
										<span className={styles.metaLabel}>Старт курса</span>
										<span className={styles.metaValue}>
											{formatGroupDisplayDate(group.dates.start)}
										</span>
									</div>
									<div className={`${styles.metaField} ${styles.metaFieldEnd}`}>
										<span className={styles.metaLabel}>Конец курса</span>
										<span className={styles.metaValue}>
											{formatGroupDisplayDate(group.dates.end)}
										</span>
									</div>
								</div>
								<div className={styles.metaDivider} />
								<div className={styles.metaDatesRow}>
									<div className={styles.metaField}>
										<span className={styles.metaLabel}>Расписание</span>
										<span className={styles.metaValue}>{scheduleDays}</span>
									</div>
									<div className={`${styles.metaField} ${styles.metaFieldEnd}`}>
										<span className={styles.metaLabel}>Время урока</span>
										<span className={styles.metaValue}>
											{group.schedule.time}
										</span>
									</div>
								</div>
							</div>

							<div className={styles.metaCard}>
								<div className={styles.metaField}>
									<span className={styles.metaLabel}>Ментор</span>
									<span className={styles.metaValue}>{group.mentor.name}</span>
								</div>
								<div className={styles.metaDivider} />
								<div className={styles.metaField}>
									<span className={styles.metaLabel}>Саппорт</span>
									<span className={styles.metaValue}>{group.support.name}</span>
								</div>
								{showPayments ? (
									<>
										<div className={styles.metaDivider} />
										<div className={styles.metaField}>
											<span className={styles.metaLabel}>Оплата в месяц</span>
											<div className={styles.metaPriceRow}>
												<span className={styles.metaValue}>
													{formatGroupPrice(group.price)}
												</span>
												{priceActions}
											</div>
										</div>
									</>
								) : null}
							</div>
						</div>

						<div className={styles.metaColumn}>
							<div className={`${styles.metaCard} ${styles.metaStatCard}`}>
								<span className={styles.metaLabel}>Количество студентов</span>
								<span className={styles.metaValueLarge}>{studentsCount}</span>
							</div>

							<div className={`${styles.metaCard} ${styles.metaStatCard}`}>
								<span className={styles.metaLabel}>Уроков в курсе</span>
								<span className={styles.metaValueLarge}>
									{group.plannedLessonsCount}
								</span>
							</div>
						</div>

						<CourseProgressPie
						progress={courseProgress}
						conducted={conductedLessonsCount}
						planned={group.plannedLessonsCount}
					/>
					</div>
				</div>
			</header>

			<GroupMonthCharts monthLabel={monthLabel} points={monthPoints} />

			{betweenChartsAndStudents}

			<div className={styles.studentsBlock}>
				<div className={styles.studentsHeader}>
					<div className={styles.studentsTitleGroup}>
						<h2 className={styles.studentsTitle}>Студенты</h2>
						<span className={styles.studentsCount}>{studentsCount}</span>
					</div>
				</div>

				{studentRows.length === 0 ? (
					<p className={styles.empty}>Нет студентов</p>
				) : (
					<GroupStudentsTable
						rows={studentRows}
						studentsBasePath={studentsBasePath}
						showPayment={showPayments}
					/>
				)}
			</div>

			<div className={styles.studentsBlock}>
				<div className={styles.studentsHeader}>
					<div className={styles.studentsTitleGroup}>
						<h2 className={styles.studentsTitle}>Рейтинг</h2>
					</div>
				</div>

				<GroupRatingTable rows={rating} />
			</div>

			{footer}
		</section>
	)
}
