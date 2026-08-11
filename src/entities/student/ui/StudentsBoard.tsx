'use client'

/** Список студентов: заголовок + поиск + переключатель вида (карточки/список). */

import { GridViewIcon, ListViewIcon } from '@/shared/ui/icons'
import { SearchField } from '@/shared/ui/SearchField'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { StudentFull, StudentStatus } from '../model/types'
import { StudentCard } from './StudentCard'
import styles from './StudentsBoard.module.scss'

type ViewMode = 'grid' | 'list'

type StudentsBoardProps = {
	students: StudentFull[]
	groupById: Map<string, string>
	studentBasePath: string
}

const STATUS_LABEL: Record<StudentStatus, string> = {
	active: 'Активен',
	completed: 'Завершил курс',
	expelled: 'Отчислен',
}

function getInitials(fullName: string) {
	return fullName
		.split(' ')
		.slice(0, 2)
		.map(part => part[0])
		.join('')
		.toUpperCase()
}

function matchesQuery(student: StudentFull, query: string): boolean {
	const normalized = query.trim().toLowerCase()
	if (!normalized) return true

	return (
		student.fullName.toLowerCase().includes(normalized) ||
		student.phone.toLowerCase().includes(normalized) ||
		student.login.toLowerCase().includes(normalized)
	)
}

export function StudentsBoard({
	students,
	groupById,
	studentBasePath,
}: StudentsBoardProps) {
	const [view, setView] = useState<ViewMode>('grid')
	const [query, setQuery] = useState('')

	const filtered = useMemo(
		() => students.filter(student => matchesQuery(student, query)),
		[students, query],
	)

	return (
		<>
			<header className={styles.header}>
				<div className={styles.headerText}>
					<h1 className={styles.title}>Студенты</h1>
					<p className={styles.summary}>
						{students.length === 0
							? 'Нет студентов в ваших группах'
							: `${students.length} в ваших группах`}
					</p>
				</div>

				<SearchField
					value={query}
					onChange={setQuery}
					placeholder='Имя, телефон, логин'
					aria-label='Поиск студента'
					className={styles.search}
				/>
				<div className={styles.viewToggle} role='group' aria-label='Вид списка'>
					<button
						type='button'
						onClick={() => setView('grid')}
						aria-pressed={view === 'grid'}
						title='Карточки'
						className={[
							styles.viewButton,
							view === 'grid' ? styles.viewButtonActive : '',
						].join(' ')}
					>
						<GridViewIcon size={18} />
					</button>
					<button
						type='button'
						onClick={() => setView('list')}
						aria-pressed={view === 'list'}
						title='Список'
						className={[
							styles.viewButton,
							view === 'list' ? styles.viewButtonActive : '',
						].join(' ')}
					>
						<ListViewIcon size={18} />
					</button>
				</div>
			</header>

			{filtered.length === 0 ? (
				<p className={styles.empty}>Студент не найден</p>
			) : view === 'grid' ? (
				<ul className={styles.grid}>
					{filtered.map(student => (
						<li key={student.id}>
							<Link
								href={`${studentBasePath}/${student.id}`}
								className={styles.cardLink}
							>
								<StudentCard
									student={student}
									groupName={groupById.get(student.groupId)}
								/>
							</Link>
						</li>
					))}
				</ul>
			) : (
				<div className={styles.tableFrame}>
					<table className={styles.table}>
						<thead>
							<tr>
								<th scope='col'>№</th>
								<th scope='col'>Студент</th>
								<th scope='col'>Группа</th>
								<th scope='col'>Статус</th>
								<th scope='col'>Телефон</th>
							</tr>
						</thead>
						<tbody>
							{filtered.map((student, index) => (
								<tr key={student.id}>
									<td className={styles.tableIndex}>{index + 1}</td>
									<td>
										<Link
											href={`${studentBasePath}/${student.id}`}
											className={styles.studentLink}
										>
											{student.avatarUrl ? (
												<img
													src={student.avatarUrl}
													alt={student.fullName}
													className={styles.avatarPhoto}
												/>
											) : (
												<span className={styles.avatar} aria-hidden>
													{getInitials(student.fullName)}
												</span>
											)}
											<span className={styles.studentName}>
												{student.fullName}
											</span>
										</Link>
									</td>
									<td>{groupById.get(student.groupId) ?? '—'}</td>
									<td>{STATUS_LABEL[student.status]}</td>
									<td>{student.phone}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</>
	)
}
