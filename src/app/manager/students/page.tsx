import Link from 'next/link'
import { getGroups } from '@/entities/group'
import { getStudents, StudentCard } from '@/entities/student'
import { StudentsHeader } from './StudentsHeader'
import { buildStudentsHref } from './studentsSearch'
import styles from './page.module.scss'

const PAGE_SIZE = 10

type ManagerStudentsPageProps = {
	searchParams: Promise<{ page?: string; q?: string }>
}

function matchesStudentQuery(
	student: {
		fullName: string
		login: string
		phone: string
		gmail: string
	},
	query: string,
) {
	const normalized = query.trim().toLowerCase()

	if (!normalized) return true

	return (
		student.fullName.toLowerCase().includes(normalized) ||
		student.login.toLowerCase().includes(normalized) ||
		student.phone.toLowerCase().includes(normalized) ||
		student.gmail.toLowerCase().includes(normalized)
	)
}

export default async function ManagerStudentsPage({
	searchParams,
}: ManagerStudentsPageProps) {
	const { page: pageParam, q: queryParam } = await searchParams
	const searchQuery = queryParam ?? ''
	const [students, groups] = await Promise.all([getStudents(), getGroups()])
	const filteredStudents = students.filter(student =>
		matchesStudentQuery(student, searchQuery),
	)
	const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE))
	const currentPage = Math.min(
		Math.max(1, Number(pageParam) || 1),
		totalPages,
	)
	const start = (currentPage - 1) * PAGE_SIZE
	const pageStudents = filteredStudents.slice(start, start + PAGE_SIZE)
	const rangeLabel =
		pageStudents.length === 0
			? '0–0'
			: `${start + 1}–${start + pageStudents.length}`

	const groupOptions = groups.map(group => ({
		id: group.id,
		name: group.name,
	}))

	const groupById = new Map(groups.map(group => [group.id, group.name]))

	return (
		<section>
			<StudentsHeader
				totalCount={filteredStudents.length}
				rangeLabel={rangeLabel}
				groups={groupOptions}
				searchQuery={searchQuery}
			/>

			<ul className={styles.list}>
				{pageStudents.map(student => (
					<li key={student.id}>
						<Link
							href={`/manager/students/${student.id}`}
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

			{totalPages > 1 && (
				<nav className={styles.pagination} aria-label='Пагинация студентов'>
					{currentPage > 1 ? (
						<Link
							href={buildStudentsHref(searchQuery, currentPage - 1)}
							className={styles.pageButton}
						>
							Назад
						</Link>
					) : (
						<span className={`${styles.pageButton} ${styles.pageDisabled}`}>
							Назад
						</span>
					)}

					<div className={styles.pageNumbers}>
						{Array.from({ length: totalPages }, (_, index) => {
							const page = index + 1
							const isActive = page === currentPage

							return isActive ? (
								<span
									key={page}
									className={`${styles.pageNumber} ${styles.pageNumberActive}`}
									aria-current='page'
								>
									{page}
								</span>
							) : (
								<Link
									key={page}
									href={buildStudentsHref(searchQuery, page)}
									className={styles.pageNumber}
								>
									{page}
								</Link>
							)
						})}
					</div>

					{currentPage < totalPages ? (
						<Link
							href={buildStudentsHref(searchQuery, currentPage + 1)}
							className={styles.pageButton}
						>
							Вперёд
						</Link>
					) : (
						<span className={`${styles.pageButton} ${styles.pageDisabled}`}>
							Вперёд
						</span>
					)}
				</nav>
			)}
		</section>
	)
}
