/** Выплаты зарплаты этому сотруднику — фильтр по затратам компании (категория «Зарплаты»), не отдельное хранилище. */

import { formatEmployeeSalary } from '@/entities/employee'
import type { ExpenseRecordFull } from '@/entities/expense'
import styles from './page.module.scss'

type EmployeeSalaryPaymentsBlockProps = {
	payments: ExpenseRecordFull[]
}

const SOURCE_LABEL: Record<ExpenseRecordFull['source'], string> = {
	manual: 'вручную',
	telegram: 'Telegram',
}

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function EmployeeSalaryPaymentsBlock({
	payments,
}: EmployeeSalaryPaymentsBlockProps) {
	const rows = [...payments].sort((a, b) => b.date.localeCompare(a.date))

	return (
		<section className={styles.panel}>
			<div className={styles.panelHead}>
				<h2 className={styles.panelTitle}>Выплаты зарплаты</h2>
				<span className={styles.panelCount}>{rows.length}</span>
			</div>

			{rows.length === 0 ? (
				<p className={styles.empty}>Выплат ещё не было</p>
			) : (
				<>
					<div className={styles.historyHeader}>
						<span>Дата</span>
						<span>Сумма</span>
						<span>Источник</span>
					</div>
					<ul className={styles.historyList}>
						{rows.map(item => (
							<li key={item.id} className={styles.historyItem}>
								<span className={styles.historyDate}>
									{formatDate(item.date)}
								</span>
								<strong className={styles.historyAmount}>
									{formatEmployeeSalary(item.amount)}
								</strong>
								<em className={styles.historyNote}>
									{SOURCE_LABEL[item.source]}
									{item.note ? ` · ${item.note}` : ''}
								</em>
							</li>
						))}
					</ul>
				</>
			)}
		</section>
	)
}
