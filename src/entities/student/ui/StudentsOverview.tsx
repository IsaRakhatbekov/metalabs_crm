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
	/** Имя только что удалённого студента — из query-параметра ?deletedStudent= */
	deletedStudentName?: string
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
	deletedStudentName,
}: StudentsOverviewProps) {
	const router = useRouter()
	const [query, setQuery] = useState('')
	const [toastDismissed, setToastDismissed] = useState(false)
	const showDeletedToast = Boolean(deletedStudentName) && !toastDismissed

	useEffect(() => {
		if (!deletedStudentName) return

		const timer = window.setTimeout(() => {
			setToastDismissed(true)
			router.replace(studentProfileBasePath)
		}, 3000)

		return () => window.clearTimeout(timer)
	}, [deletedStudentName, studentProfileBasePath, router])
	const dashboard = buildStudentsDashboard({ students, payments, today })

	const groupById = new Map(groups.map(group => [group.id, group.name]))
	const trimmedQuery = query.trim()
	const searchResults =
		trimmedQuery.length > 0
			? students.filter(student => matchesStudentQuery(student, trimmedQuery))
			: []

	return (
		<section className={styles.page}>
			{showDeletedToast ? (
				<p className={styles.toast}>
					Студент «{deletedStudentName}» удалён, причина ухода сохранена.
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
						studentProfileBasePath={studentProfileBasePath}
					/>
				)}
			</section>
		</section>
	)
}
