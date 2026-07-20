/** Карточка сотрудника с группами и прогрессом курса. */

import { ProgressBar } from '@/shared/ui/ProgressBar'
import type { EmployeeFull, EmployeeGroupInfo } from '../model/types'
import styles from './EmployeeCard.module.scss'

const roleLabel = {
	mentor: 'Ментор',
	support: 'Саппорт',
} as const

const employeeStatusLabel = {
	active: 'Активен',
	archived: 'В архиве',
} as const

const groupStatusLabel = {
	planned: 'Запланирована',
	active: 'Активна',
	completed: 'Завершена',
	archived: 'Архив',
} as const

type EmployeeCardProps = {
	employee: EmployeeFull
	groups?: EmployeeGroupInfo[]
}

function getInitials(fullName: string) {
	return fullName
		.split(' ')
		.slice(0, 2)
		.map(part => part[0])
		.join('')
		.toUpperCase()
}

export function EmployeeCard({ employee, groups = [] }: EmployeeCardProps) {
	return (
		<article className={styles.card}>
			<div className={styles.header}>
				<span
					className={[
						styles.avatarWrap,
						styles[`status_${employee.status}`],
					].join(' ')}
				>
					<span className={styles.avatar} aria-hidden>
						{getInitials(employee.fullName)}
					</span>
				</span>
				<span className={styles.role}>{roleLabel[employee.role]}</span>
			</div>

			<div className={styles.identity}>
				<h2 className={styles.name}>{employee.fullName}</h2>
				<p className={styles.subtitle}>
					@{employee.login} · {employeeStatusLabel[employee.status]}
				</p>
			</div>

			<p className={styles.phone}>{employee.phone}</p>

			<div className={styles.groupsBlock}>
				<div className={styles.tableHead}>
					<span>Группа</span>
					<span>Время</span>
					<span>Статус</span>
				</div>

				{groups.length === 0 ? (
					<p className={styles.emptyGroups}>Нет назначенных групп</p>
				) : (
					<ul className={styles.groupsList}>
						{groups.map(group => (
							<li key={group.id} className={styles.groupRow}>
								<div className={styles.groupMain}>
									<span className={styles.groupName}>{group.name}</span>
									<span className={styles.groupTime}>{group.time}</span>
									<span className={styles.groupStatus}>
										{groupStatusLabel[group.status]}
									</span>
								</div>
								<ProgressBar value={group.progress} label='Прогресс курса' />
							</li>
						))}
					</ul>
				)}
			</div>
		</article>
	)
}
