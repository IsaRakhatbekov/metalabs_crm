/** Блок студентов группы: поиск + горизонтальный список карточек. */

'use client'

import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { StudentCard, type StudentFull } from '@/entities/student'
import { SearchField } from '@/shared/ui/SearchField'
import styles from './page.module.scss'

type GroupStudentsBlockProps = {
	groupName: string
	students: StudentFull[]
}

function matchesStudentQuery(student: StudentFull, query: string): boolean {
	const normalized = query.trim().toLowerCase()
	if (!normalized) return true

	return [student.fullName, student.login, student.phone].some(value =>
		value.toLowerCase().includes(normalized),
	)
}

export function GroupStudentsBlock({
	groupName,
	students,
}: GroupStudentsBlockProps) {
	const listRef = useRef<HTMLUListElement>(null)
	const [query, setQuery] = useState('')
	const [debouncedQuery, setDebouncedQuery] = useState('')
	const [listMinHeight, setListMinHeight] = useState<number | null>(null)

	useEffect(() => {
		const timeoutId = window.setTimeout(() => {
			setDebouncedQuery(query)
		}, 300)

		return () => window.clearTimeout(timeoutId)
	}, [query])

	const filtered = students.filter(student =>
		matchesStudentQuery(student, debouncedQuery),
	)

	useLayoutEffect(() => {
		const list = listRef.current
		if (!list || filtered.length === 0) return

		const height = list.offsetHeight
		setListMinHeight(prev => (prev == null ? height : Math.max(prev, height)))
	}, [filtered.length, students])

	return (
		<div className={styles.studentsBlock}>
			<div className={styles.studentsHeaderWithSearch}>
				<h2 className={styles.studentsTitle}>Студенты</h2>
				<SearchField
					className={styles.studentsSearch}
					value={query}
					onChange={setQuery}
					placeholder='Поиск…'
					aria-label='Поиск студентов'
				/>
				<span className={styles.studentsCount}>{students.length}</span>
			</div>

			<ul
				ref={listRef}
				className={styles.studentsList}
				style={listMinHeight ? { minHeight: listMinHeight } : undefined}
			>
				{filtered.length === 0 ? (
					<li className={styles.studentsListEmpty}>
						<svg
							className={styles.studentsListEmptyIcon}
							viewBox='0 0 32 32'
							fill='none'
							aria-hidden
						>
							<path
								fill='currentColor'
								d='M16-0.034C7.159-0.034-0.035,7.158-0.035,16S7.159,32.034,16,32.034S32.035,24.842,32.035,16 S24.841-0.034,16-0.034z M16,30.966C7.748,30.966,1.035,24.252,1.035,16S7.748,1.034,16,1.034S30.965,7.748,30.965,16 S24.252,30.966,16,30.966z'
							/>
							<path
								fill='currentColor'
								d='M16.163,19.823c-2.789,0-5.477,1.179-7.374,3.235c-0.2,0.217-0.187,0.555,0.031,0.755 c0.216,0.2,0.554,0.188,0.755-0.03c1.695-1.838,4.096-2.892,6.587-2.892c2.529,0,4.956,1.081,6.656,2.967 c0.105,0.116,0.251,0.176,0.397,0.176c0.128,0,0.256-0.045,0.358-0.138c0.219-0.197,0.237-0.535,0.039-0.755 C21.709,21.032,18.994,19.823,16.163,19.823z'
							/>
							<path
								fill='currentColor'
								d='M10.5,16.5c1.103,0,2-0.897,2-2s-0.897-2-2-2s-2,0.897-2,2S9.397,16.5,10.5,16.5z M10.5,13.5 c0.551,0,1,0.448,1,1s-0.449,1-1,1s-1-0.448-1-1S9.949,13.5,10.5,13.5z'
							/>
							<path
								fill='currentColor'
								d='M21.5,16.5c1.103,0,2-0.897,2-2s-0.897-2-2-2s-2,0.897-2,2S20.397,16.5,21.5,16.5z M21.5,13.5 c0.551,0,1,0.448,1,1s-0.449,1-1,1s-1-0.448-1-1S20.949,13.5,21.5,13.5z'
							/>
						</svg>
						<span>Никого не найдено</span>
					</li>
				) : (
					filtered.map(student => (
						<li key={student.id}>
							<Link
								href={`/support/students/${student.id}`}
								className={styles.cardLink}
							>
								<StudentCard student={student} groupName={groupName} />
							</Link>
						</li>
					))
				)}
			</ul>
		</div>
	)
}
