/** Сводка студентов: KPI, должники. */

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { GroupFull } from '@/entities/group'
import type { PaymentFull } from '@/entities/payment'
import { SearchField } from '@/shared/ui/SearchField'
import { buildStudentsDashboard } from '../model/buildStudentsDashboard'
import type { StudentFull } from '../model/types'
import { StudentCard } from './StudentCard'
import { StudentsDebtorsTable } from './StudentsDebtorsTable'
import styles from './StudentsOverview.module.scss'

type StudentsOverviewProps = {
	students: StudentFull[]
	groups: GroupFull[]
	payments: PaymentFull[]
	today: string
	/** Базовый путь профиля, напр. /director/students */
	studentProfileBasePath: string
	/** Имя только что отчисленного студента — из query-параметра ?expelledStudent= */
	expelledStudentName?: string
	/** id менеджера, кто фиксирует отсрочку — если не передан, кнопка "Отсрочить" скрыта. */
	recordedBy?: string
}

function matchesStudentQuery(student: StudentFull, query: string): boolean {
	const normalized = query.trim().toLowerCase()
	if (!normalized) return false

	return (
		student.fullName.toLowerCase().includes(normalized) ||
		student.login.toLowerCase().includes(normalized) ||
		student.phone.toLowerCase().includes(normalized) ||
		student.gmail.toLowerCase().includes(normalized)
	)
}

export function StudentsOverview({
	students,
	groups,
	payments,
	today,
	studentProfileBasePath,
	expelledStudentName,
	recordedBy,
}: StudentsOverviewProps) {
	const router = useRouter()
	const [query, setQuery] = useState('')
	const [toastDismissed, setToastDismissed] = useState(false)
	const showExpelledToast = Boolean(expelledStudentName) && !toastDismissed

	useEffect(() => {
		if (!expelledStudentName) return

		const timer = window.setTimeout(() => {
			setToastDismissed(true)
			router.replace(studentProfileBasePath)
		}, 3000)

		return () => window.clearTimeout(timer)
	}, [expelledStudentName, studentProfileBasePath, router])
	const dashboard = buildStudentsDashboard({
		students,
		payments,
		today,
		groups,
	})

	const groupById = new Map(groups.map(group => [group.id, group.name]))
	const trimmedQuery = query.trim()
	const searchResults =
		trimmedQuery.length > 0
			? students.filter(student => matchesStudentQuery(student, trimmedQuery))
			: []

	return (
		<section className={styles.page}>
			{showExpelledToast ? (
				<p className={styles.toast}>
					Студент «{expelledStudentName}» отчислен, причина ухода сохранена.
				</p>
			) : null}

			<header className={styles.header}>
				<div className={styles.headerTitle}>
					<h1 className={styles.title}>Студенты</h1>
					<span className={styles.count}>{students.length}</span>
				</div>

				<SearchField
					className={styles.search}
					value={query}
					onChange={setQuery}
					placeholder='Имя, логин, телефон, gmail'
					aria-label='Поиск студента'
				/>
			</header>

			{trimmedQuery.length > 0 ? (
				<div className={styles.searchResults}>
					{searchResults.length === 0 ? (
						<p className={styles.empty}>Никого не нашлось</p>
					) : (
						<ul className={styles.searchList}>
							{searchResults.map(student => (
								<li key={student.id}>
									<Link
										href={`${studentProfileBasePath}/${student.id}`}
										className={styles.searchCardLink}
									>
										<StudentCard
											student={student}
											groupName={groupById.get(student.groupId)}
										/>
									</Link>
								</li>
							))}
						</ul>
					)}
				</div>
			) : null}

			<div className={styles.summaryGrid}>
				{dashboard.summary.map(item => (
					<div key={item.label} className={styles.summaryCard}>
						<span className={styles.summaryLabel}>{item.label}</span>
						<span className={styles.summaryValue}>{item.value}</span>
					</div>
				))}
			</div>

			<section className={styles.debtorsSection}>
				<div className={styles.debtorsHead}>
					<h2 className={styles.debtorsTitle}>Должники</h2>
					<span className={styles.debtorsCount}>{dashboard.debtorsCount}</span>
				</div>

				{dashboard.debtorRows.length === 0 ? (
					<p className={styles.empty}>Нет должников</p>
				) : (
					<StudentsDebtorsTable
						rows={dashboard.debtorRows}
						groups={groups.map(group => ({ id: group.id, name: group.name }))}
						studentProfileBasePath={studentProfileBasePath}
						recordedBy={recordedBy}
					/>
				)}
			</section>

			{dashboard.deferredRows.length > 0 ? (
				<section className={styles.debtorsSection}>
					<div className={styles.debtorsHead}>
						<h2 className={styles.debtorsTitle}>Отсрочки</h2>
						<span className={styles.debtorsCount}>
							{dashboard.deferredRows.length}
						</span>
					</div>

					<ul className={styles.deferredList}>
						{dashboard.deferredRows.map(row => (
							<li key={row.paymentId} className={styles.deferredItem}>
								<Link
									href={`${studentProfileBasePath}/${row.studentId}`}
									className={styles.deferredLink}
								>
									<span className={styles.deferredName}>{row.fullName}</span>
									<span className={styles.deferredBadge}>
										До {row.toDateLabel}
									</span>
								</Link>
								{row.note ? (
									<p className={styles.deferredNote}>{row.note}</p>
								) : null}
							</li>
						))}
					</ul>
				</section>
			) : null}
		</section>
	)
}
