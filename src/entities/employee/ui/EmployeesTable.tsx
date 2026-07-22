/** Таблица сотрудников: пары ментор/саппорт одной группы со скобкой. */

import Link from 'next/link'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import type { EmployeePair, EmployeePairRow } from '../model/buildEmployeePairs'
import styles from './EmployeesTable.module.scss'

const roleLabel = {
	mentor: 'Ментор',
	support: 'Саппорт',
} as const

type EmployeesTableProps = {
	pairs: EmployeePair[]
	/** Базовый путь группы, напр. /director/groups */
	groupBasePath: string
}

function EmployeeCells({
	row,
	groupBasePath,
}: {
	row: EmployeePairRow
	groupBasePath: string
}) {
	const isUnassigned = row.employeeId === 'unassigned'

	return (
		<>
			<td>
				<span className={styles.employeeName}>
					{isUnassigned ? 'Не назначен' : row.fullName}
				</span>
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

export function EmployeesTable({ pairs, groupBasePath }: EmployeesTableProps) {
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
					</tr>
				</thead>
				{pairs.map(pair => (
					<tbody key={pair.groupId} className={styles.pairBody}>
						<tr>
							<td rowSpan={2} className={styles.bracketCell}>
								<span className={styles.bracket} aria-hidden />
							</td>
							<EmployeeCells row={pair.mentor} groupBasePath={groupBasePath} />
							<td rowSpan={2} className={styles.progressCell}>
								<ProgressBar value={pair.progress} />
							</td>
						</tr>
						<tr>
							<EmployeeCells row={pair.support} groupBasePath={groupBasePath} />
						</tr>
					</tbody>
				))}
			</table>
		</div>
	)
}
