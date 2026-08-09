/** Таблица сотрудников: пары ментор/саппорт одной группы со скобкой. */

import Link from 'next/link'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import type { EmployeePair, EmployeePairRow } from '../model/buildEmployeePairs'
import { formatEmployeeSalary } from '../model/formatEmployeeSalary'
import styles from './EmployeesTable.module.scss'

const roleLabel = {
	mentor: 'Ментор',
	support: 'Саппорт',
} as const

type EmployeesTableProps = {
	pairs: EmployeePair[]
	/** Базовый путь группы, напр. /director/groups */
	groupBasePath: string
	/** Базовый путь карточки сотрудника, напр. /director/employees */
	employeeBasePath?: string
	/** Колонка «Оклад» — по умолчанию видна; менеджеру её видеть не нужно */
	showSalary?: boolean
}

function EmployeeCells({
	row,
	groupBasePath,
	employeeBasePath,
}: {
	row: EmployeePairRow
	groupBasePath: string
	employeeBasePath?: string
}) {
	const isUnassigned = row.employeeId === 'unassigned'

	return (
		<>
			<td>
				{isUnassigned ? (
					<span className={styles.employeeName}>Не назначен</span>
				) : employeeBasePath ? (
					<Link
						href={`${employeeBasePath}/${row.employeeId}`}
						className={styles.employeeLink}
					>
						{row.fullName}
					</Link>
				) : (
					<span className={styles.employeeName}>{row.fullName}</span>
				)}
				{row.phone ? (
					<span className={styles.employeePhone}>{row.phone}</span>
				) : null}
			</td>
			<td>{roleLabel[row.role]}</td>
			<td>
				<Link
					href={`${groupBasePath}/${row.groupId}`}
					className={styles.groupLink}
				>
					{row.groupName}
				</Link>
			</td>
			<td className={styles.daysCell}>{row.days}</td>
			<td className={styles.timeCell}>{row.time}</td>
		</>
	)
}

function SalaryCell({ row }: { row: EmployeePairRow }) {
	const isUnassigned = row.employeeId === 'unassigned'

	return (
		<td className={styles.salaryCell}>
			{isUnassigned ? '—' : formatEmployeeSalary(row.salary)}
		</td>
	)
}

export function EmployeesTable({
	pairs,
	groupBasePath,
	employeeBasePath,
	showSalary = true,
}: EmployeesTableProps) {
	if (pairs.length === 0) {
		return <p className={styles.empty}>Нет назначений</p>
	}

	return (
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col' className={styles.bracketHead}>
							<span className={styles.srOnly}>Связка</span>
						</th>
						<th scope='col'>Сотрудник</th>
						<th scope='col'>Роль</th>
						<th scope='col'>Группа</th>
						<th scope='col'>Дни</th>
						<th scope='col'>Время</th>
						<th scope='col'>Прогресс курса</th>
						{showSalary ? <th scope='col'>Оклад</th> : null}
					</tr>
				</thead>
				{pairs.map(pair => (
					<tbody key={pair.groupId} className={styles.pairBody}>
						<tr>
							<td rowSpan={2} className={styles.bracketCell}>
								<span className={styles.bracket} aria-hidden />
							</td>
							<EmployeeCells
								row={pair.mentor}
								groupBasePath={groupBasePath}
								employeeBasePath={employeeBasePath}
							/>
							<td rowSpan={2} className={styles.progressCell}>
								<ProgressBar value={pair.progress} />
							</td>
							{showSalary ? <SalaryCell row={pair.mentor} /> : null}
						</tr>
						<tr>
							<EmployeeCells
								row={pair.support}
								groupBasePath={groupBasePath}
								employeeBasePath={employeeBasePath}
							/>
							{showSalary ? <SalaryCell row={pair.support} /> : null}
						</tr>
					</tbody>
				))}
			</table>
		</div>
	)
}
