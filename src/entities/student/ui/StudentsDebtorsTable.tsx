'use client'

/** Таблица должников для раздела студентов: частичная оплата, отсрочка. */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { updatePaymentAction } from '@/entities/payment'
import { parseAmount } from '@/shared/lib/parseAmount'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { DateRangeField } from '@/shared/ui/DateRangeField'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { Select } from '@/shared/ui/Select'
import type { StudentsDebtorRow } from '../model/buildStudentsDashboard'
import styles from './StudentsDebtorsTable.module.scss'

type StudentsDebtorsTableProps = {
	rows: StudentsDebtorRow[]
	groups: { id: string; name: string }[]
	studentProfileBasePath: string
	/** Если передан — доступна кнопка "Отсрочить" (право фиксировать есть только у менеджера). */
	recordedBy?: string
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export function StudentsDebtorsTable({
	rows,
	groups,
	studentProfileBasePath,
	recordedBy,
}: StudentsDebtorsTableProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [active, setActive] = useState<StudentsDebtorRow | null>(null)
	const [toDate, setToDate] = useState('')
	const [note, setNote] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [groupId, setGroupId] = useState('')
	const [showCustomRange, setShowCustomRange] = useState(false)
	const [customFrom, setCustomFrom] = useState('')
	const [customTo, setCustomTo] = useState('')
	const [showAmountRange, setShowAmountRange] = useState(false)
	const [amountFrom, setAmountFrom] = useState('')
	const [amountTo, setAmountTo] = useState('')

	const minAmount = parseAmount(amountFrom)
	const maxAmount = parseAmount(amountTo)
	const hasActiveFilter = Boolean(
		groupId || (customFrom && customTo) || minAmount != null || maxAmount != null,
	)

	const filteredRows = rows.filter(row => {
		if (groupId && row.groupId !== groupId) return false
		if (customFrom && customTo) {
			if (row.date < customFrom || row.date > customTo) return false
		}
		if (minAmount != null && row.amount < minAmount) return false
		if (maxAmount != null && row.amount > maxAmount) return false
		return true
	})

	const resetFilters = () => {
		setGroupId('')
		setCustomFrom('')
		setCustomTo('')
		setAmountFrom('')
		setAmountTo('')
	}

	const openDefer = (row: StudentsDebtorRow) => {
		setActive(row)
		setToDate('')
		setNote('')
		setError(null)
	}

	const closeDefer = () => {
		setActive(null)
		setError(null)
	}

	const handleDefer = () => {
		if (!active || !recordedBy) return

		if (!/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
			setError('Выберите новую дату оплаты')
			return
		}

		setError(null)

		startTransition(async () => {
			try {
				const updated = await updatePaymentAction(active.paymentId, {
					nextPlannedDate: toDate,
					activeDeferral: {
						fromDate: active.date,
						toDate,
						note: note.trim() ? note.trim() : null,
						recordedBy,
						requestedAt: todayValue(),
					},
				})

				if (!updated) {
					setError('Не удалось сохранить отсрочку')
					return
				}

				setActive(null)
				router.refresh()
			} catch {
				setError('Не удалось сохранить отсрочку')
			}
		})
	}

	return (
		<div>
			<div className={styles.toolbar}>
				<div className={styles.groupFilter}>
					<Select
						value={groupId}
						onChange={setGroupId}
						options={[
							{ value: '', label: 'Все группы' },
							...groups.map(group => ({ value: group.id, label: group.name })),
						]}
					/>
				</div>

				<button
					type='button'
					className={[
						styles.periodToggle,
						showCustomRange ? styles.periodToggleActive : '',
					]
						.filter(Boolean)
						.join(' ')}
					onClick={() => setShowCustomRange(current => !current)}
				>
					Дата оплаты
				</button>

				{showCustomRange ? (
					<div className={styles.periodRange}>
						<DateRangeField
							fromValue={customFrom}
							toValue={customTo}
							onChangeFrom={setCustomFrom}
							onChangeTo={setCustomTo}
						/>
					</div>
				) : null}

				<button
					type='button'
					className={[
						styles.periodToggle,
						showAmountRange ? styles.periodToggleActive : '',
					]
						.filter(Boolean)
						.join(' ')}
					onClick={() => setShowAmountRange(current => !current)}
				>
					Сумма долга
				</button>

				{showAmountRange ? (
					<div className={styles.amountRange}>
						<Input
							type='text'
							inputMode='numeric'
							placeholder='От'
							aria-label='Сумма долга от'
							value={amountFrom}
							onChange={event => setAmountFrom(event.target.value)}
						/>
						<span className={styles.amountDash} aria-hidden>
							—
						</span>
						<Input
							type='text'
							inputMode='numeric'
							placeholder='До'
							aria-label='Сумма долга до'
							value={amountTo}
							onChange={event => setAmountTo(event.target.value)}
						/>
					</div>
				) : null}

				{hasActiveFilter ? (
					<button
						type='button'
						className={styles.periodReset}
						onClick={resetFilters}
					>
						Сбросить фильтры
					</button>
				) : null}
			</div>

			<div className={styles.tableFrame}>
				{filteredRows.length === 0 ? (
					<p className={styles.empty}>
						{hasActiveFilter
							? 'Нет должников по этому фильтру'
							: 'Нет должников'}
					</p>
				) : (
					<table className={styles.table}>
						<thead>
							<tr>
								<th scope='col'>№</th>
								<th scope='col'>Имя</th>
								<th scope='col'>Группа</th>
								<th scope='col'>Телефон</th>
								<th scope='col'>Сумма</th>
								<th scope='col'>Дата оплаты</th>
								<th scope='col'>Статус оплаты</th>
								{recordedBy ? (
									<th scope='col'>
										<span className={styles.srOnly}>Действие</span>
									</th>
								) : null}
							</tr>
						</thead>
						<tbody>
							{filteredRows.map((row, index) => {
								const href = `${studentProfileBasePath}/${row.studentId}`
								const isPartial = row.paidAmount != null && row.dueAmount != null

								return (
									<tr key={row.paymentId}>
										<td className={styles.tableIndex}>{index + 1}</td>
										<td>
											<Link href={href} className={styles.nameLink}>
												{row.fullName}
											</Link>
										</td>
										<td>{row.groupName}</td>
										<td>
											<Link href={href} className={styles.cellLink}>
												{row.phone}
											</Link>
										</td>
										<td className={styles.amountCell}>
											{formatMoney(row.amount)}
											{isPartial ? (
												<span className={styles.partialNote}>
													Внесено {formatMoney(row.paidAmount as number)} из{' '}
													{formatMoney(row.dueAmount as number)}
												</span>
											) : null}
										</td>
										<td>
											<Link href={href} className={styles.cellLink}>
												{row.dateLabel}
											</Link>
										</td>
										<td>
											<span className={styles.badge}>Должен</span>
										</td>
										{recordedBy ? (
											<td className={styles.actionCell}>
												<Button
													variant='secondary'
													onClick={() => openDefer(row)}
												>
													Отсрочить
												</Button>
											</td>
										) : null}
									</tr>
								)
							})}
						</tbody>
					</table>
				)}
			</div>

			<Modal open={Boolean(active)} onClose={closeDefer} title='Отсрочить оплату'>
				{active ? (
					<form
						className={styles.form}
						onSubmit={event => {
							event.preventDefault()
							handleDefer()
						}}
					>
						<p className={styles.modalStudentName}>{active.fullName}</p>

						<DateField
							label='Новая дата оплаты'
							value={toDate}
							onChange={setToDate}
						/>

						<Input
							label='Комментарий (необязательно)'
							type='text'
							value={note}
							onChange={event => setNote(event.target.value)}
							disabled={isPending}
							placeholder='Например: попросил перенести на 15-е'
						/>

						{error ? <p className={styles.error}>{error}</p> : null}

						<div className={styles.modalActions}>
							<Button
								type='button'
								variant='secondary'
								onClick={closeDefer}
								disabled={isPending}
							>
								Отмена
							</Button>
							<Button type='submit' disabled={isPending}>
								{isPending ? 'Сохранение…' : 'Сохранить'}
							</Button>
						</div>
					</form>
				) : null}
			</Modal>
		</div>
	)
}
