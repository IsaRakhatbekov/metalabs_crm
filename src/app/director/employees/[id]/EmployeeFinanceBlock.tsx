'use client'

/** История оклада, авансы и сумма к выплате — для должностей без групп. */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	formatEmployeeSalary,
	type AdvanceRecord,
	type SalaryChange,
} from '@/entities/employee'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { addEmployeeAdvanceAction } from './addEmployeeAdvanceAction'
import styles from './page.module.scss'

type EmployeeFinanceBlockProps = {
	employeeId: string
	salary: number
	salaryHistory: SalaryChange[]
	advances: AdvanceRecord[]
	advancesTotal: number
	advancesThisMonth: number
	amountToPay: number
	monthLabel: string
}

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function EmployeeFinanceBlock({
	employeeId,
	salary,
	salaryHistory,
	advances,
	advancesTotal,
	advancesThisMonth,
	amountToPay,
	monthLabel,
}: EmployeeFinanceBlockProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [amount, setAmount] = useState('')
	const [note, setNote] = useState('')
	const [error, setError] = useState('')

	const handleAddAdvance = () => {
		setError('')
		startTransition(async () => {
			const result = await addEmployeeAdvanceAction({
				employeeId,
				amount,
				note,
			})
			if (!result.ok) {
				setError(result.error)
				return
			}
			setAmount('')
			setNote('')
			router.refresh()
		})
	}

	const history = [...salaryHistory].sort((a, b) =>
		b.changedAt.localeCompare(a.changedAt),
	)
	const advanceRows = [...advances].sort((a, b) =>
		b.issuedAt.localeCompare(a.issuedAt),
	)

	return (
		<div className={styles.finance}>
			<ul className={styles.financeSummary}>
				<li className={styles.financeKpi}>
					<span className={styles.financeKpiLabel}>Оклад</span>
					<p className={styles.financeKpiValue}>
						{formatEmployeeSalary(salary)}
					</p>
				</li>
				<li className={styles.financeKpi}>
					<span className={styles.financeKpiLabel}>Авансы за всё время</span>
					<p className={styles.financeKpiValue}>
						{formatEmployeeSalary(advancesTotal)}
					</p>
				</li>
				<li className={styles.financeKpi}>
					<span className={styles.financeKpiLabel}>
						Авансы · {monthLabel}
					</span>
					<p className={styles.financeKpiValue}>
						{formatEmployeeSalary(advancesThisMonth)}
					</p>
				</li>
				<li className={styles.financeKpi}>
					<span className={styles.financeKpiLabel}>
						К выплате · {monthLabel}
					</span>
					<p className={`${styles.financeKpiValue} ${styles.amountToPay}`}>
						{formatEmployeeSalary(amountToPay)}
					</p>
				</li>
			</ul>

			<section className={styles.financeSection}>
				<h2 className={styles.groupsTitle}>История оклада</h2>
				{history.length === 0 ? (
					<p className={styles.empty}>Нет записей</p>
				) : (
					<ul className={styles.historyList}>
						{history.map(item => (
							<li key={item.id} className={styles.historyItem}>
								<span className={styles.historyDate}>
									{formatDate(item.changedAt)}
								</span>
								<strong className={styles.historyAmount}>
									{formatEmployeeSalary(item.amount)}
								</strong>
								{item.note ? (
									<em className={styles.historyNote}>{item.note}</em>
								) : null}
							</li>
						))}
					</ul>
				)}
			</section>

			<section className={styles.financeSection}>
				<h2 className={styles.groupsTitle}>Авансы</h2>

				<div className={styles.advanceForm}>
					<Input
						label='Сумма'
						name='advanceAmount'
						value={amount}
						onChange={event =>
							setAmount(event.target.value.replace(/\D/g, ''))
						}
						inputMode='numeric'
						autoComplete='off'
					/>
					<Input
						label='Комментарий'
						name='advanceNote'
						value={note}
						onChange={event => setNote(event.target.value)}
						autoComplete='off'
					/>
					<div className={styles.advanceAction}>
						<Button
							type='button'
							onClick={handleAddAdvance}
							disabled={isPending || !amount}
						>
							Добавить
						</Button>
					</div>
				</div>

				{error ? <p className={styles.financeError}>{error}</p> : null}

				{advanceRows.length === 0 ? (
					<p className={styles.empty}>Нет авансов</p>
				) : (
					<ul className={styles.historyList}>
						{advanceRows.map(item => (
							<li key={item.id} className={styles.historyItem}>
								<span className={styles.historyDate}>
									{formatDate(item.issuedAt)}
								</span>
								<strong className={styles.historyAmount}>
									{formatEmployeeSalary(item.amount)}
								</strong>
								{item.note ? (
									<em className={styles.historyNote}>{item.note}</em>
								) : null}
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	)
}
