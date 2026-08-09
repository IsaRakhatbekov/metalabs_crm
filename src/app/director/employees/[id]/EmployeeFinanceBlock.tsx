'use client'

/** Авансы, сдельные выплаты и сумма к выплате. История фактических выплат — отдельным блоком в самом низу профиля. */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	formatEmployeeSalary,
	type AdvanceRecord,
	type EmployeePlan,
	type PieceWorkPaymentRecord,
	type SalaryType,
} from '@/entities/employee'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { addEmployeeAdvanceAction } from './addEmployeeAdvanceAction'
import { addEmployeePiecePaymentAction } from './addEmployeePiecePaymentAction'
import styles from './page.module.scss'

type EmployeeFinanceBlockProps = {
	employeeId: string
	salaryType: SalaryType
	salary: number | null
	advances: AdvanceRecord[]
	advancesTotal: number
	advancesThisMonth: number
	pieceWorkPayments: PieceWorkPaymentRecord[]
	pieceWorkTotal: number
	pieceWorkThisMonth: number
	absenceDeductionThisMonth: number
	extraLessonsThisMonth: number
	bonusesThisMonth: number
	monthFulfilledPlans: EmployeePlan[]
	monthLabel: string
}

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function EmployeeFinanceBlock({
	employeeId,
	salaryType,
	salary,
	advances,
	advancesTotal,
	advancesThisMonth,
	pieceWorkPayments,
	pieceWorkTotal,
	pieceWorkThisMonth,
	absenceDeductionThisMonth,
	extraLessonsThisMonth,
	bonusesThisMonth,
	monthFulfilledPlans,
	monthLabel,
}: EmployeeFinanceBlockProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [amount, setAmount] = useState('')
	const [note, setNote] = useState('')
	const [error, setError] = useState('')
	const [pieceAmount, setPieceAmount] = useState('')
	const [pieceNote, setPieceNote] = useState('')
	const [pieceError, setPieceError] = useState('')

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

	const handleAddPiecePayment = () => {
		setPieceError('')
		startTransition(async () => {
			const result = await addEmployeePiecePaymentAction({
				employeeId,
				amount: pieceAmount,
				note: pieceNote,
			})
			if (!result.ok) {
				setPieceError(result.error)
				return
			}
			setPieceAmount('')
			setPieceNote('')
			router.refresh()
		})
	}

	const advanceRows = [...advances].sort((a, b) =>
		b.issuedAt.localeCompare(a.issuedAt),
	)
	const pieceWorkRows = [...pieceWorkPayments].sort((a, b) =>
		b.paidAt.localeCompare(a.paidAt),
	)

	return (
		<div className={styles.finance}>
			<ul className={styles.financeSummary}>
				{salaryType === 'piece' ? (
					<>
						<li className={styles.financeKpi}>
							<span className={styles.financeKpiLabel}>Сдельно за всё время</span>
							<p className={styles.financeKpiValue}>
								{formatEmployeeSalary(pieceWorkTotal)}
							</p>
						</li>
						<li className={styles.financeKpi}>
							<span className={styles.financeKpiLabel}>
								Сдельно · {monthLabel}
							</span>
							<p className={styles.financeKpiValue}>
								{formatEmployeeSalary(pieceWorkThisMonth)}
							</p>
						</li>
					</>
				) : (
					<>
						<li className={styles.financeKpi}>
							<span className={styles.financeKpiLabel}>Оклад</span>
							<p className={styles.financeKpiValue}>
								{formatEmployeeSalary(salary)}
							</p>
						</li>
						{absenceDeductionThisMonth > 0 ? (
							<li className={styles.financeKpi}>
								<span className={styles.financeKpiLabel}>
									Вычет за пропуски · {monthLabel}
								</span>
								<p className={styles.financeKpiValue}>
									{formatEmployeeSalary(absenceDeductionThisMonth)}
								</p>
							</li>
						) : null}
						{salaryType === 'lesson' && extraLessonsThisMonth > 0 ? (
							<li className={styles.financeKpi}>
								<span className={styles.financeKpiLabel}>
									Доп. занятия · {monthLabel}
								</span>
								<p className={styles.financeKpiValue}>
									{formatEmployeeSalary(extraLessonsThisMonth)}
								</p>
							</li>
						) : null}
					</>
				)}
				{bonusesThisMonth > 0 ? (
					<li className={styles.financeKpi}>
						<span className={styles.financeKpiLabel}>
							Премии · {monthLabel}
						</span>
						<p className={styles.financeKpiValue}>
							{formatEmployeeSalary(bonusesThisMonth)}
						</p>
					</li>
				) : null}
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
			</ul>

			{monthFulfilledPlans.length > 0 ? (
				<section className={styles.financeSection}>
					<h2 className={styles.groupsTitle}>Премии · {monthLabel}</h2>
					<div className={styles.historyHeader}>
						<span>Дата</span>
						<span>Сумма</span>
						<span>План</span>
					</div>
					<ul className={styles.historyList}>
						{monthFulfilledPlans.map(plan => (
							<li key={plan.id} className={styles.historyItem}>
								<span className={styles.historyDate}>
									{plan.fulfilledAt ? formatDate(plan.fulfilledAt) : '—'}
								</span>
								<strong className={styles.historyAmount}>
									{formatEmployeeSalary(plan.bonusAmount)}
								</strong>
								<em className={styles.historyNote}>{plan.title}</em>
							</li>
						))}
					</ul>
				</section>
			) : null}

			{salaryType === 'piece' ? (
				<section className={styles.financeSection}>
					<h2 className={styles.groupsTitle}>Сдельные выплаты</h2>

					<div className={styles.advanceForm}>
						<Input
							label='Сумма'
							name='pieceAmount'
							value={pieceAmount}
							onChange={event =>
								setPieceAmount(event.target.value.replace(/\D/g, ''))
							}
							inputMode='numeric'
							autoComplete='off'
						/>
						<Input
							label='Комментарий'
							name='pieceNote'
							value={pieceNote}
							onChange={event => setPieceNote(event.target.value)}
							autoComplete='off'
						/>
						<div className={styles.advanceAction}>
							<Button
								type='button'
								onClick={handleAddPiecePayment}
								disabled={isPending || !pieceAmount}
							>
								Добавить
							</Button>
						</div>
					</div>

					{pieceError ? <p className={styles.financeError}>{pieceError}</p> : null}

					{pieceWorkRows.length === 0 ? (
						<p className={styles.empty}>Выплат ещё не было</p>
					) : (
						<>
							<div className={styles.historyHeader}>
								<span>Дата</span>
								<span>Сумма</span>
								<span>Комментарий</span>
							</div>
							<ul className={styles.historyList}>
								{pieceWorkRows.map(item => (
									<li key={item.id} className={styles.historyItem}>
										<span className={styles.historyDate}>
											{formatDate(item.paidAt)}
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
						</>
					)}
				</section>
			) : null}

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
					<>
						<div className={styles.historyHeader}>
							<span>Дата</span>
							<span>Сумма</span>
							<span>Комментарий</span>
						</div>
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
					</>
				)}
			</section>
		</div>
	)
}
