/** Затраты компании: директор фиксирует расходы (коммуналка, канцелярия и т.п.). */

import { getEmployees } from '@/entities/employee'
import { getExpenseCategories, getExpenses } from '@/entities/expense'
import { FinanceExpensesBoard } from './FinanceExpensesBoard'
import styles from './page.module.scss'

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export default async function DirectorFinancePage() {
	const today = todayValue()
	const month = today.slice(0, 7)

	const [categories, expenses, employees] = await Promise.all([
		getExpenseCategories(),
		getExpenses({ month }),
		getEmployees({ status: 'active' }),
	])

	const monthName = new Date(
		Number(month.slice(0, 4)),
		Number(month.slice(5, 7)) - 1,
		1,
	).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })
	const monthLabel = monthName.charAt(0).toUpperCase() + monthName.slice(1)

	return (
		<section className={styles.page}>
			<header className={styles.header}>
				<h1 className={styles.title}>Финансы: затраты</h1>
				<p className={styles.month}>
					<span className={styles.monthLabel}>Текущий месяц</span>
					<span className={styles.monthValue}>{monthLabel}</span>
				</p>
			</header>

			<FinanceExpensesBoard
				categories={categories}
				expenses={expenses}
				employees={employees.map(employee => ({
					value: employee.id,
					label: employee.fullName,
				}))}
				today={today}
			/>
		</section>
	)
}
