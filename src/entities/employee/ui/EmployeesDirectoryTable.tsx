/** Общая таблица всех сотрудников. */

import Link from 'next/link'
import type { EmployeeDirectoryRow } from '../model/buildEmployeeDirectoryRows'
import { formatEmployeeSalary } from '../model/formatEmployeeSalary'
import { EditIcon, TrashIcon } from '@/shared/ui/icons'
import styles from './EmployeesDirectoryTable.module.scss'

type EmployeesDirectoryTableProps = {
	rows: EmployeeDirectoryRow[]
	/** Базовый путь карточки, напр. /director/employees */
	employeeBasePath?: string
	onEdit?: (employeeId: string) => void
	onDismiss?: (employeeId: string) => void
	actionsDisabled?: boolean
}

export function EmployeesDirectoryTable({
	rows,
	employeeBasePath,
	onEdit,
	onDismiss,
	actionsDisabled,
}: EmployeesDirectoryTableProps) {
	if (rows.length === 0) {
		return <p className={styles.empty}>Нет сотрудников</p>
	}

	const showActions = Boolean(onEdit || onDismiss)
	const showGroupsColumn = rows.some(
		row => row.role === 'mentor' || row.role === 'support',
	)

	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>№</th>
						<th scope='col'>Имя</th>
						<th scope='col'>Телефон</th>
						<th scope='col'>Должность</th>
						{showGroupsColumn ? <th scope='col'>Группы</th> : null}
						<th scope='col'>Оклад</th>
						{showActions ? (
							<th scope='col' className={styles.actionsHead}>
								<span className={styles.srOnly}>Действия</span>
							</th>
						) : null}
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => (
						<tr key={row.id}>
							<td className={styles.index}>{index + 1}</td>
							<td>
								{employeeBasePath ? (
									<Link
										href={`${employeeBasePath}/${row.id}`}
										className={styles.nameLink}
									>
										{row.fullName}
									</Link>
								) : (
									<span className={styles.name}>{row.fullName}</span>
								)}
							</td>
							<td className={styles.phone}>{row.phone}</td>
							<td>{row.roleLabel}</td>
							{showGroupsColumn ? (
								<td className={styles.groups}>
									{row.groupNames.length > 0
										? row.groupNames.join(', ')
										: '—'}
								</td>
							) : null}
							<td className={styles.salary}>
								{formatEmployeeSalary(row.salary)}
							</td>
							{showActions ? (
								<td className={styles.actions}>
									<div className={styles.actionsGroup}>
										{onEdit ? (
											<button
												type='button'
												className={styles.editButton}
												disabled={actionsDisabled}
												onClick={() => onEdit(row.id)}
												aria-label='Редактировать'
											>
												<span className={styles.actionIcon}>
													<EditIcon size={16} />
												</span>
												<span className={styles.editLabel}>Изменить</span>
											</button>
										) : null}
										{onDismiss ? (
											<button
												type='button'
												className={styles.dismissButton}
												disabled={actionsDisabled}
												onClick={() => onDismiss(row.id)}
												aria-label='Уволить'
											>
												<span className={styles.actionIcon}>
													<TrashIcon size={16} />
												</span>
												<span className={styles.dismissLabel}>Уволить</span>
											</button>
										) : null}
									</div>
								</td>
							) : null}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}
