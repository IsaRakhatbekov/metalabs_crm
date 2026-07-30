'use client'

/**
 * Выбор студента для отчёта — тулбар (группа + поиск) в один ряд и таблица вместо карточек.
 * Карточки было неудобно листать при 50-100 студентах (правки после созвона).
 */

import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { StudentFull, StudentStatus } from '@/entities/student'
import { SearchField } from '@/shared/ui/SearchField'
import type { SelectOption } from '@/shared/ui/Select'
import { ReportEntitySelect } from '../ReportEntitySelect'
import styles from '../page.module.scss'

const STATUS_LABEL: Record<StudentStatus, string> = {
	active: 'Активен',
	completed: 'Завершил курс',
	expelled: 'Отчислен',
}

type StudentPickerTableProps = {
	students: StudentFull[]
	groupById: Map<string, string>
	/** Текущий фильтр по группе (из query) — переносим его в ссылку на отчёт студента. */
	groupFilterId: string
	groupOptions: SelectOption[]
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

export function StudentPickerTable({
	students,
	groupById,
	groupFilterId,
	groupOptions,
}: StudentPickerTableProps) {
	const [query, setQuery] = useState('')

	const filteredStudents = useMemo(
		() => students.filter(student => matchesQuery(student, query)),
		[students, query],
	)

	return (
		<>
			<div className={styles.toolbar}>
				<ReportEntitySelect
					label='Группа'
					paramName='groupId'
					basePath='/director/reports/student'
					options={groupOptions}
					value={groupFilterId}
					placeholder='Все группы'
				/>
				<SearchField
					value={query}
					onChange={setQuery}
					placeholder='Имя, телефон, логин'
					aria-label='Поиск студента'
					className={styles.toolbarSearch}
				/>
			</div>

			{students.length === 0 ? (
				<p className={styles.empty}>Нет студентов</p>
			) : filteredStudents.length === 0 ? (
				<p className={styles.empty}>Студент не найден</p>
			) : (
				<div className={styles.reportTableWrap}>
					<table className={styles.reportTable}>
						<thead>
							<tr>
								<th scope='col'>Имя</th>
								<th scope='col'>Телефон</th>
								<th scope='col'>Группа</th>
								<th scope='col'>Статус</th>
							</tr>
						</thead>
						<tbody>
							{filteredStudents.map(student => (
								<tr key={student.id}>
									<td>
										<Link
											href={
												groupFilterId
													? `/director/reports/student?studentId=${student.id}&groupId=${encodeURIComponent(groupFilterId)}`
													: `/director/reports/student?studentId=${student.id}`
											}
											className={styles.nameLink}
										>
											{student.fullName}
										</Link>
									</td>
									<td>{student.phone}</td>
									<td>{groupById.get(student.groupId) ?? student.groupId}</td>
									<td>{STATUS_LABEL[student.status]}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</>
	)
}
