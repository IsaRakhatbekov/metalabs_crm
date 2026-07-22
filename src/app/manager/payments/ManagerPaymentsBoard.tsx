'use client'

/** Операционный раздел оплат менеджера: очередь + фиксация. */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, useTransition } from 'react'
import {
	addPaymentRecordAction,
	type MonthPaymentKind,
	type PaymentMethod,
} from '@/entities/payment'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { SearchField } from '@/shared/ui/SearchField'
import { Select } from '@/shared/ui/Select'
import styles from './page.module.scss'

/** Пока нет auth — фиксируем от имени менеджера-мока. */
const MANAGER_RECORDED_BY = 'user-mgr1'

const KIND_LABEL: Record<MonthPaymentKind, string> = {
	paid: 'Оплатил',
	awaiting: 'Ожидается',
	overdue: 'Должен',
}

const METHOD_OPTIONS = [
	{ value: 'cash', label: 'Наличные' },
	{ value: 'online', label: 'Онлайн' },
]

type FilterKey = 'all' | MonthPaymentKind

export type ManagerPaymentRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	groupName: string
	kind: MonthPaymentKind
	amount: number
	date: string
}

type ManagerPaymentsBoardProps = {
	rows: ManagerPaymentRow[]
	summary: {
		overdueCount: number
		overdueSum: number
		awaitingCount: number
		awaitingSum: number
		paidCount: number
		paidSum: number
	}
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export function ManagerPaymentsBoard({
	rows,
	summary,
}: ManagerPaymentsBoardProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [filter, setFilter] = useState<FilterKey>('all')
	const [query, setQuery] = useState('')
	const [active, setActive] = useState<ManagerPaymentRow | null>(null)
	const [amount, setAmount] = useState('')
	const [paidAt, setPaidAt] = useState(todayValue())
	const [method, setMethod] = useState<PaymentMethod>('cash')
	const [error, setError] = useState<string | null>(null)
	const [showSuccess, setShowSuccess] = useState(false)

	useEffect(() => {
		if (!showSuccess) return
		const timer = window.setTimeout(() => setShowSuccess(false), 2800)
		return () => window.clearTimeout(timer)
	}, [showSuccess])

	const filteredRows = useMemo(() => {
		const normalized = query.trim().toLocaleLowerCase()

		return rows.filter(row => {
			if (filter !== 'all' && row.kind !== filter) return false
			if (!normalized) return true

			return (
				row.fullName.toLocaleLowerCase().includes(normalized) ||
				row.phone.toLocaleLowerCase().includes(normalized) ||
				row.groupName.toLocaleLowerCase().includes(normalized)
			)
		})
	}, [filter, query, rows])

	const openRecord = (row: ManagerPaymentRow) => {
		setActive(row)
		setAmount(String(row.amount))
		setPaidAt(todayValue())
		setMethod('cash')
		setError(null)
	}

	const closeRecord = () => {
		setActive(null)
		setError(null)
	}

	const handleRecord = () => {
		if (!active) return

		const nextAmount = Number(amount.replace(/\s/g, '').replace(',', '.'))

		if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
			setError('Сумма должна быть больше 0')
			return
		}

		if (!/^\d{4}-\d{2}-\d{2}$/.test(paidAt)) {
			setError('Укажите дату оплаты')
			return
		}

		setError(null)

		startTransition(async () => {
			try {
				const updated = await addPaymentRecordAction(active.paymentId, {
					amount: nextAmount,
					paidAt,
					method,
					recordedBy: MANAGER_RECORDED_BY,
					note: null,
				})

				if (!updated) {
					setError('Не удалось зафиксировать оплату')
					return
				}

				closeRecord()
				setShowSuccess(true)
				router.refresh()
			} catch {
				setError('Не удалось зафиксировать оплату')
			}
		})
	}

	const filters: Array<{ key: FilterKey; label: string; count: number }> = [
		{ key: 'all', label: 'Все', count: rows.length },
		{ key: 'overdue', label: 'Должники', count: summary.overdueCount },
		{ key: 'awaiting', label: 'Ожидается', count: summary.awaitingCount },
		{ key: 'paid', label: 'Оплатили', count: summary.paidCount },
	]

	return (
		<div className={styles.board}>
			{showSuccess ? (
				<div className={styles.successBanner} role='status' aria-live='polite'>
					<span className={styles.successMark} aria-hidden>
						✓
					</span>
					<span>Оплата зафиксирована</span>
				</div>
			) : null}

			<div className={styles.summaryGrid}>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Должники</span>
					<span className={styles.summaryValue}>{summary.overdueCount}</span>
					<span className={styles.summarySum}>
						{formatMoney(summary.overdueSum)}
					</span>
				</div>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Ожидается</span>
					<span className={styles.summaryValue}>{summary.awaitingCount}</span>
					<span className={styles.summarySum}>
						{formatMoney(summary.awaitingSum)}
					</span>
				</div>
				<div className={styles.summaryCard}>
					<span className={styles.summaryLabel}>Оплатили</span>
					<span className={styles.summaryValue}>{summary.paidCount}</span>
					<span className={styles.summarySum}>
						{formatMoney(summary.paidSum)}
					</span>
				</div>
			</div>

			<div className={styles.toolbar}>
				<div className={styles.filters} role='tablist' aria-label='Фильтр оплат'>
					{filters.map(item => (
						<button
							key={item.key}
							type='button'
							role='tab'
							aria-selected={filter === item.key}
							className={[
								styles.filter,
								filter === item.key ? styles.filterActive : '',
							]
								.filter(Boolean)
								.join(' ')}
							onClick={() => setFilter(item.key)}
						>
							{item.label}
							<span className={styles.filterCount}>{item.count}</span>
						</button>
					))}
				</div>

				<SearchField
					className={styles.search}
					value={query}
					onChange={setQuery}
					placeholder='Студент, телефон, группа'
					aria-label='Поиск по оплатам'
				/>
			</div>

			{filteredRows.length === 0 ? (
				<p className={styles.empty}>Нет записей</p>
			) : (
				<div className={styles.tableFrame}>
					<table className={styles.table}>
						<thead>
							<tr>
								<th scope='col'>Студент</th>
								<th scope='col'>Группа</th>
								<th scope='col'>Статус</th>
								<th scope='col'>Сумма</th>
								<th scope='col'>Дата</th>
								<th scope='col'>
									<span className={styles.srOnly}>Действие</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{filteredRows.map(row => (
								<tr key={row.paymentId}>
									<td>
										<Link
											href={`/manager/students/${row.studentId}`}
											className={styles.nameLink}
										>
											{row.fullName}
										</Link>
										<span className={styles.phone}>{row.phone}</span>
									</td>
									<td>{row.groupName}</td>
									<td>
										<span
											className={[
												styles.kindBadge,
												styles[`kind_${row.kind}`],
											].join(' ')}
										>
											{KIND_LABEL[row.kind]}
										</span>
									</td>
									<td className={styles.amountCell}>
										{formatMoney(row.amount)}
									</td>
									<td>{formatRuDate(row.date)}</td>
									<td className={styles.actionCell}>
										{row.kind !== 'paid' ? (
											<Button
												variant='secondary'
												onClick={() => openRecord(row)}
											>
												Зафиксировать
											</Button>
										) : null}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			<Modal
				open={Boolean(active)}
				onClose={closeRecord}
				title='Зафиксировать оплату'
			>
				{active ? (
					<div className={styles.modalBody}>
						<div className={styles.modalStudent}>
							<p className={styles.modalStudentName}>{active.fullName}</p>
							<p className={styles.modalStudentMeta}>
								{active.groupName} · план {formatMoney(active.amount)}
							</p>
						</div>

						<form
							className={styles.form}
							onSubmit={event => {
								event.preventDefault()
								handleRecord()
							}}
						>
							<div className={styles.formRow}>
								<Input
									label='Сумма'
									type='text'
									inputMode='numeric'
									value={amount}
									onChange={event => setAmount(event.target.value)}
									disabled={isPending}
								/>
								<Input
									label='Дата оплаты'
									type='date'
									value={paidAt}
									onChange={event => setPaidAt(event.target.value)}
									disabled={isPending}
								/>
							</div>

							<Select
								label='Способ'
								value={method}
								options={METHOD_OPTIONS}
								onChange={value => setMethod(value as PaymentMethod)}
								disabled={isPending}
							/>

							{error ? <p className={styles.error}>{error}</p> : null}

							<div className={styles.modalActions}>
								<Button
									variant='secondary'
									onClick={closeRecord}
									disabled={isPending}
								>
									Отмена
								</Button>
								<Button onClick={handleRecord} disabled={isPending}>
									{isPending ? 'Сохранение…' : 'Зафиксировать'}
								</Button>
							</div>
						</form>
					</div>
				) : null}
			</Modal>
		</div>
	)
}
