'use client'

/** Форма фиксации затраты + таблица за месяц. */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	addExpenseAction,
	createExpenseCategoryAction,
	deleteExpenseAction,
	type ExpenseCategoryFull,
	type ExpenseRecordFull,
} from '@/entities/expense'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { PlusIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { Select } from '@/shared/ui/Select'
import styles from './page.module.scss'

const NEW_CATEGORY = '__new__'
const NO_EMPLOYEE = ''
/** Имя категории, для которой имеет смысл привязка к сотруднику. */
const SALARY_CATEGORY_NAME = 'Зарплаты'

type EmployeeOption = { value: string; label: string }

type FinanceExpensesBoardProps = {
	categories: ExpenseCategoryFull[]
	expenses: ExpenseRecordFull[]
	employees: EmployeeOption[]
	today: string
}

const ALL_FILTER = 'all'

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

export function FinanceExpensesBoard({
	categories,
	expenses,
	employees,
	today,
}: FinanceExpensesBoardProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [categoryId, setCategoryId] = useState('')
	const [newCategoryName, setNewCategoryName] = useState('')
	const [amount, setAmount] = useState('')
	const [date, setDate] = useState(today)
	const [note, setNote] = useState('')
	const [employeeId, setEmployeeId] = useState(NO_EMPLOYEE)
	const [error, setError] = useState<string | null>(null)
	const [filter, setFilter] = useState<string>(ALL_FILTER)

	const selectedCategoryName =
		categoryId === NEW_CATEGORY
			? newCategoryName.trim()
			: (categories.find(item => item.id === categoryId)?.name ?? '')
	const showEmployeeField = selectedCategoryName === SALARY_CATEGORY_NAME
	const employeeOptions = [
		{ value: NO_EMPLOYEE, label: 'Не выбран' },
		...employees,
	]

	const [isCategoryModalOpen, setCategoryModalOpen] = useState(false)
	const [categoryModalName, setCategoryModalName] = useState('')
	const [categoryModalError, setCategoryModalError] = useState<string | null>(null)
	const [isCategoryPending, startCategoryTransition] = useTransition()

	const categoryOptions = [
		...categories.map(item => ({ value: item.id, label: item.name })),
		{ value: NEW_CATEGORY, label: '+ Новая категория' },
	]

	const filterTabs = [
		{
			key: ALL_FILTER,
			label: 'Все',
			total: expenses.reduce((sum, item) => sum + item.amount, 0),
		},
		...categories.map(category => ({
			key: category.id,
			label: category.name,
			total: expenses
				.filter(item => item.categoryId === category.id)
				.reduce((sum, item) => sum + item.amount, 0),
		})),
	]

	const filteredExpenses =
		filter === ALL_FILTER
			? expenses
			: expenses.filter(item => item.categoryId === filter)
	const filteredTotal = filteredExpenses.reduce(
		(sum, item) => sum + item.amount,
		0,
	)

	const resetForm = () => {
		setCategoryId('')
		setNewCategoryName('')
		setAmount('')
		setDate(today)
		setNote('')
		setEmployeeId(NO_EMPLOYEE)
		setError(null)
	}

	const handleSubmit = () => {
		const nextAmount = Number(amount.replace(/\s/g, '').replace(',', '.'))

		if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
			setError('Сумма должна быть больше 0')
			return
		}

		if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
			setError('Укажите дату')
			return
		}

		const isNewCategory = categoryId === NEW_CATEGORY
		const trimmedNewName = newCategoryName.trim()

		if (isNewCategory && !trimmedNewName) {
			setError('Укажите название категории')
			return
		}

		if (!isNewCategory && !categoryId) {
			setError('Выберите категорию')
			return
		}

		setError(null)

		startTransition(async () => {
			try {
				const result = await addExpenseAction({
					categoryId,
					newCategoryName: isNewCategory ? trimmedNewName : undefined,
					amount: nextAmount,
					date,
					note: note.trim() ? note.trim() : null,
					employeeId: showEmployeeField && employeeId ? employeeId : undefined,
				})

				if (!result.ok) {
					setError(result.error)
					return
				}

				resetForm()
				router.refresh()
			} catch {
				setError('Не удалось сохранить')
			}
		})
	}

	const handleDelete = (id: string) => {
		startTransition(async () => {
			await deleteExpenseAction(id)
			router.refresh()
		})
	}

	const closeCategoryModal = () => {
		setCategoryModalOpen(false)
		setCategoryModalName('')
		setCategoryModalError(null)
	}

	const handleCreateCategory = () => {
		const name = categoryModalName.trim()
		if (!name) {
			setCategoryModalError('Укажите название категории')
			return
		}

		setCategoryModalError(null)
		startCategoryTransition(async () => {
			const result = await createExpenseCategoryAction({ name })
			if (!result.ok) {
				setCategoryModalError(result.error)
				return
			}
			closeCategoryModal()
			router.refresh()
		})
	}

	return (
		<>
			<section className={styles.section}>
				<div className={styles.sectionHead}>
					<h2 className={styles.sectionTitle}>Новая затрата</h2>
				</div>

				<form
					className={styles.expenseForm}
					onSubmit={event => {
						event.preventDefault()
						handleSubmit()
					}}
				>
					<div className={styles.formRow}>
						<Select
							label='Категория'
							value={categoryId}
							options={categoryOptions}
							onChange={setCategoryId}
							disabled={isPending}
						/>

						{categoryId === NEW_CATEGORY ? (
							<Input
								label='Название категории'
								type='text'
								value={newCategoryName}
								onChange={event => setNewCategoryName(event.target.value)}
								disabled={isPending}
							/>
						) : null}

						{showEmployeeField ? (
							<Select
								label='Сотрудник (необязательно)'
								value={employeeId}
								options={employeeOptions}
								onChange={setEmployeeId}
								disabled={isPending}
							/>
						) : null}

						<Input
							label='Сумма'
							type='text'
							inputMode='numeric'
							value={amount}
							onChange={event => setAmount(event.target.value)}
							disabled={isPending}
						/>

						<DateField label='Дата' value={date} onChange={setDate} />
					</div>

					<Input
						label='Комментарий (необязательно)'
						type='text'
						value={note}
						onChange={event => setNote(event.target.value)}
						disabled={isPending}
						placeholder='Например: за июль, наличными'
					/>

					{error ? <p className={styles.error}>{error}</p> : null}

					<div className={styles.formActions}>
						<Button type='submit' disabled={isPending}>
							{isPending ? 'Сохранение…' : 'Добавить затрату'}
						</Button>
					</div>
				</form>
			</section>

			<section className={styles.section}>
				<div className={styles.sectionHead}>
					<div className={styles.sectionTitleGroup}>
						<h2 className={styles.sectionTitle}>Затраты за месяц</h2>
						<span className={styles.sectionHint}>{formatMoney(filteredTotal)}</span>
					</div>
				</div>

				<div className={styles.filtersRow}>
					<div className={styles.filters} role='tablist' aria-label='Фильтр по категориям'>
						{filterTabs.map(tab => (
							<button
								key={tab.key}
								type='button'
								role='tab'
								aria-selected={filter === tab.key}
								className={[
									styles.filter,
									filter === tab.key ? styles.filterActive : '',
								]
									.filter(Boolean)
									.join(' ')}
								onClick={() => setFilter(tab.key)}
							>
								{tab.label}
								<span className={styles.filterSum}>{formatMoney(tab.total)}</span>
							</button>
						))}
					</div>

					<Button variant='secondary' onClick={() => setCategoryModalOpen(true)}>
						Категория
						<PlusIcon size={16} />
					</Button>
				</div>

				<Modal
					open={isCategoryModalOpen}
					onClose={closeCategoryModal}
					title='Новая категория'
				>
					<div className={styles.categoryModalBody}>
						<Input
							label='Название категории'
							name='newExpenseCategoryName'
							value={categoryModalName}
							onChange={event => setCategoryModalName(event.target.value)}
							disabled={isCategoryPending}
							placeholder='Например: Реклама'
						/>

						{categoryModalError ? (
							<p className={styles.error}>{categoryModalError}</p>
						) : null}

						<div className={styles.formActions}>
							<Button
								onClick={handleCreateCategory}
								disabled={isCategoryPending}
							>
								{isCategoryPending ? 'Создание…' : 'Создать категорию'}
							</Button>
						</div>
					</div>
				</Modal>

				{filteredExpenses.length === 0 ? (
					<p className={styles.empty}>Затрат в этой категории ещё не было</p>
				) : (
					<div className={styles.tableFrame}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th scope='col'>Категория</th>
									<th scope='col'>Сумма</th>
									<th scope='col'>Сотрудник</th>
									<th scope='col'>Дата</th>
									<th scope='col'>Комментарий</th>
									<th scope='col'>
										<span className={styles.srOnly}>Действие</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{filteredExpenses.map(item => (
									<tr key={item.id}>
										<td>{item.categoryLabel}</td>
										<td className={styles.amountCell}>
											{formatMoney(item.amount)}
										</td>
										<td>{item.employeeName ?? '—'}</td>
										<td>{formatRuDate(item.date)}</td>
										<td title={item.note ?? undefined}>{item.note ?? '—'}</td>
										<td className={styles.actionCell}>
											<DeleteButton
												onClick={() => handleDelete(item.id)}
												disabled={isPending}
											>
												Удалить
											</DeleteButton>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</>
	)
}
