'use client'

/** Таблица должников для раздела студентов: частичная оплата, отсрочка. */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { updatePaymentAction } from '@/entities/payment'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import type { StudentsDebtorRow } from '../model/buildStudentsDashboard'
import styles from './StudentsDebtorsTable.module.scss'

type StudentsDebtorsTableProps = {
	rows: StudentsDebtorRow[]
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
	studentProfileBasePath,
	recordedBy,
}: StudentsDebtorsTableProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [active, setActive] = useState<StudentsDebtorRow | null>(null)
	const [toDate, setToDate] = useState('')
	const [note, setNote] = useState('')
	const [error, setError] = useState<string | null>(null)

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
		<div className={styles.tableFrame}>
			<table className={styles.table}>
				<thead>
					<tr>
						<th scope='col'>№</th>
						<th scope='col'>Имя</th>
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
					{rows.map((row, index) => {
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
