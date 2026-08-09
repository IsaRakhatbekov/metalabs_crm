/** Доп. занятия сверх расписания группы — фиксация надбавки к зарплате ментора/саппорта. */

import { ExtraLessonsBoard, getAbsenceRecords } from '@/entities/employee-attendance'
import { getEmployees } from '@/entities/employee'
import { getStudents } from '@/entities/student'
import styles from './page.module.scss'

export default async function DirectorExtraLessonsPage() {
	const [employees, students, records] = await Promise.all([
		getEmployees({ status: 'active' }),
		getStudents({ status: 'active' }),
		getAbsenceRecords({ type: 'extra-lesson' }),
	])

	const lessonEmployees = employees
		.filter(employee => employee.salaryType === 'lesson')
		.map(employee => ({ id: employee.id, fullName: employee.fullName }))
	const studentOptions = students.map(student => ({
		id: student.id,
		fullName: student.fullName,
	}))

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Доп. занятия</h1>
				<p className={styles.hint}>
					Ментор/саппорт позанимался со студентом сверх расписания группы —
					надбавка прибавляется к зарплате за месяц.
				</p>
			</header>

			<ExtraLessonsBoard
				records={records}
				employees={lessonEmployees}
				students={studentOptions}
				employeeBasePath='/director/employees'
			/>
		</section>
	)
}
