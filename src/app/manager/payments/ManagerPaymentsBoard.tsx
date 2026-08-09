'use client'

/** Операционный раздел оплат менеджера: очередь + фиксация. */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import {
	addPaymentRecordAction,
	updatePaymentAction,
	type MonthPaymentKind,
	type PaymentMethod,
} from '@/entities/payment'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { SearchField } from '@/shared/ui/SearchField'
import { Select } from '@/shared/ui/Select'
import styles from './page.module.scss'

const KIND_LABEL: Record<MonthPaymentKind, string> = {
	paid: 'Оплатил',
	awaiting: 'Ожидается',
	overdue: 'Должен',
}

const METHOD_OPTIONS = [
	{ value: 'cash', label: 'Наличные' },
	{ value: 'online', label: 'Онлайн' },
]

type FilterKey = 'all' | MonthPaymentKind | 'upcoming' | 'deferred'

export type ManagerPaymentRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	groupId: string
	groupName: string
	kind: MonthPaymentKind
	amount: number
	date: string
	/** Только у строк вкладки «Через 3 дня» — сколько дней осталось до срока. */
	daysUntilDue?: number
	/** Уже оплачено в счёт этого месяца — только при частичной оплате. */
	paidAmount?: number
	/** Полная плановая сумма месяца — вместе с paidAmount. */
	dueAmount?: number
}

export type ManagerDeferredRow = {
	paymentId: string
	studentId: string
	fullName: string
	phone: string
	groupId: string
	groupName: string
	toDate: string
	toDateLabel: string
	note: string | null
}

type ManagerPaymentsBoardProps = {
	rows: ManagerPaymentRow[]
	/** Оплаты со сроком в ближайшие N дней — отдельная вкладка «Через 3 дня». */
	upcomingRows: ManagerPaymentRow[]
	/** Профили с активной отсрочкой — отдельная вкладка «Отсрочка». */
	deferredRows: ManagerDeferredRow[]
	/** Для фильтра по группе. */
	groups: { id: string; name: string }[]
	summary: {
		overdueCount: number
		overdueSum: number
		awaitingCount: number
		awaitingSum: number
		paidCount: number
		paidSum: number
	}
	/** Дата на момент рендера страницы (сервер) — под дефолт полей формы, чтобы не расходиться с SSR. */
	today: string
	recordedBy: string
}

function formatDueHint(daysUntilDue: number): string {
	if (daysUntilDue <= 0) return 'Сегодня'
	if (daysUntilDue === 1) return 'Завтра'
	return `Через ${daysUntilDue} дн.`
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
	upcomingRows,
	deferredRows,
	groups,
	summary,
	today,
	recordedBy,
}: ManagerPaymentsBoardProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [filter, setFilter] = useState<FilterKey>('all')
	const [query, setQuery] = useState('')
	const [groupId, setGroupId] = useState('')
	const [active, setActive] = useState<ManagerPaymentRow | null>(null)
	const [amount, setAmount] = useState('')
	const [paidAt, setPaidAt] = useState(today)
	const [method, setMethod] = useState<PaymentMethod>('cash')
	const [note, setNote] = useState('')
	const [receiptUrl, setReceiptUrl] = useState<string | null>(null)
	const receiptInputRef = useRef<HTMLInputElement>(null)
	const [error, setError] = useState<string | null>(null)
	const [showSuccess, setShowSuccess] = useState(false)
	const [deferTarget, setDeferTarget] = useState<ManagerPaymentRow | null>(null)
	const [deferToDate, setDeferToDate] = useState('')
	const [deferNote, setDeferNote] = useState('')
	const [deferError, setDeferError] = useState<string | null>(null)

	useEffect(() => {
		if (!showSuccess) return
		const timer = window.setTimeout(() => setShowSuccess(false), 2800)
		return () => window.clearTimeout(timer)
	}, [showSuccess])

	const sourceRows = filter === 'upcoming' ? upcomingRows : rows

	const filteredRows = useMemo(() => {
		const normalized = query.trim().toLocaleLowerCase()

		if (filter === 'deferred') return []

		return sourceRows.filter(row => {
			if (filter !== 'all' && filter !== 'upcoming' && row.kind !== filter) {
				return false
			}
			if (groupId && row.groupId !== groupId) return false
			if (!normalized) return true

			return (
				row.fullName.toLocaleLowerCase().includes(normalized) ||
				row.phone.toLocaleLowerCase().includes(normalized) ||
				row.groupName.toLocaleLowerCase().includes(normalized)
			)
		})
	}, [filter, query, groupId, sourceRows])

	const filteredDeferredRows = useMemo(() => {
		if (filter !== 'deferred') return []
		const normalized = query.trim().toLocaleLowerCase()

		return deferredRows.filter(row => {
			if (groupId && row.groupId !== groupId) return false
			if (!normalized) return true
			return (
				row.fullName.toLocaleLowerCase().includes(normalized) ||
				row.phone.toLocaleLowerCase().includes(normalized) ||
				row.groupName.toLocaleLowerCase().includes(normalized)
			)
		})
	}, [filter, query, groupId, deferredRows])

	const openRecord = (row: ManagerPaymentRow) => {
		setActive(row)
		setAmount(String(row.amount))
		setPaidAt(todayValue())
		setMethod('cash')
		setNote('')
		setReceiptUrl(null)
		setError(null)
	}

	const closeRecord = () => {
		if (receiptUrl) URL.revokeObjectURL(receiptUrl)
		setActive(null)
		setReceiptUrl(null)
		setError(null)
	}

	const handleReceiptSelected = (files: FileList | null) => {
		const file = files?.[0]
		if (!file) return

		if (receiptUrl) URL.revokeObjectURL(receiptUrl)
		setReceiptUrl(URL.createObjectURL(file))
	}

	const removeReceipt = () => {
		if (receiptUrl) URL.revokeObjectURL(receiptUrl)
		setReceiptUrl(null)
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
					recordedBy,
					note: note.trim() ? note.trim() : null,
					receiptUrl,
					dueAmountHint: active.dueAmount ?? active.amount,
				})

				if (!updated) {
					setError('Не удалось зафиксировать оплату')
					return
				}

				/* Чек теперь принадлежит сохранённой записи — не отзываем object URL, только сбрасываем форму. */
				setActive(null)
				setReceiptUrl(null)
				setNote('')
				setError(null)
				setShowSuccess(true)
				router.refresh()
			} catch {
				setError('Не удалось зафиксировать оплату')
			}
		})
	}

	const openDefer = (row: ManagerPaymentRow) => {
		setDeferTarget(row)
		setDeferToDate('')
		setDeferNote('')
		setDeferError(null)
	}

	const closeDefer = () => {
		setDeferTarget(null)
		setDeferError(null)
	}

	const handleDefer = () => {
		if (!deferTarget) return

		if (!/^\d{4}-\d{2}-\d{2}$/.test(deferToDate)) {
			setDeferError('Выберите новую дату оплаты')
			return
		}

		setDeferError(null)

		startTransition(async () => {
			try {
				const updated = await updatePaymentAction(deferTarget.paymentId, {
					nextPlannedDate: deferToDate,
					activeDeferral: {
						fromDate: deferTarget.date,
						toDate: deferToDate,
						note: deferNote.trim() ? deferNote.trim() : null,
						recordedBy,
						requestedAt: todayValue(),
					},
				})

				if (!updated) {
					setDeferError('Не удалось сохранить отсрочку')
					return
				}

				setDeferTarget(null)
				router.refresh()
			} catch {
				setDeferError('Не удалось сохранить отсрочку')
			}
		})
	}

	const filters: Array<{ key: FilterKey; label: string; count: number }> = [
		{ key: 'all', label: 'Все', count: rows.length },
		{ key: 'overdue', label: 'Должники', count: summary.overdueCount },
		{ key: 'awaiting', label: 'Ожидается', count: summary.awaitingCount },
		{ key: 'paid', label: 'Оплатили', count: summary.paidCount },
		{ key: 'upcoming', label: 'Через 3 дня', count: upcomingRows.length },
		{ key: 'deferred', label: 'Отсрочка', count: deferredRows.length },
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

				<SearchField
					className={styles.search}
					value={query}
					onChange={setQuery}
					placeholder='Студент, телефон, группа'
					aria-label='Поиск по оплатам'
				/>
			</div>

			{filter === 'deferred' ? (
				filteredDeferredRows.length === 0 ? (
					<p className={styles.empty}>Нет отсрочек</p>
				) : (
					<div className={styles.tableFrame}>
						<table className={styles.table}>
							<thead>
								<tr>
									<th scope='col'>Студент</th>
									<th scope='col'>Группа</th>
									<th scope='col'>Новая дата</th>
									<th scope='col'>Комментарий</th>
								</tr>
							</thead>
							<tbody>
								{filteredDeferredRows.map(row => (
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
												className={[styles.kindBadge, styles.kind_awaiting].join(
													' ',
												)}
											>
												До {row.toDateLabel}
											</span>
										</td>
										<td title={row.note ?? undefined}>{row.note ?? '—'}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)
			) : filteredRows.length === 0 ? (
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
										{row.paidAmount != null && row.dueAmount != null ? (
											<span className={styles.partialNote}>
												Оплачено {formatMoney(row.paidAmount)} из{' '}
												{formatMoney(row.dueAmount)}
											</span>
										) : null}
									</td>
									<td>
									{formatRuDate(row.date)}
									{row.daysUntilDue !== undefined ? (
										<span className={styles.dueHint}>
											{formatDueHint(row.daysUntilDue)}
										</span>
									) : null}
								</td>
									<td className={styles.actionCell}>
										{row.kind !== 'paid' ? (
											<div className={styles.actionButtons}>
												<Button
													variant='secondary'
													onClick={() => openRecord(row)}
												>
													Зафиксировать
												</Button>
												<Button
													variant='secondary'
													onClick={() => openDefer(row)}
												>
													Отсрочить
												</Button>
											</div>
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

							<Input
								label='Комментарий (необязательно)'
								type='text'
								value={note}
								onChange={event => setNote(event.target.value)}
								disabled={isPending}
								placeholder='Например: оплатил частично, остаток позже'
							/>

							<div className={styles.receiptField}>
								<span className={styles.receiptLabel}>Чек</span>
								<input
									ref={receiptInputRef}
									type='file'
									accept='image/*'
									className={styles.srOnly}
									onChange={event => {
										handleReceiptSelected(event.target.files)
										event.target.value = ''
									}}
								/>
								{receiptUrl ? (
									<div className={styles.receiptPreview}>
										<img src={receiptUrl} alt='Чек оплаты' />
										<Button
											type='button'
											variant='secondary'
											onClick={removeReceipt}
											disabled={isPending}
										>
											Убрать
										</Button>
									</div>
								) : (
									<Button
										type='button'
										variant='secondary'
										onClick={() => receiptInputRef.current?.click()}
										disabled={isPending}
									>
										Прикрепить чек
									</Button>
								)}
							</div>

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

			<Modal
				open={Boolean(deferTarget)}
				onClose={closeDefer}
				title='Отсрочить оплату'
			>
				{deferTarget ? (
					<form
						className={styles.form}
						onSubmit={event => {
							event.preventDefault()
							handleDefer()
						}}
					>
						<p className={styles.modalStudentName}>{deferTarget.fullName}</p>

						<DateField
							label='Новая дата оплаты'
							value={deferToDate}
							onChange={setDeferToDate}
						/>

						<Input
							label='Комментарий (необязательно)'
							type='text'
							value={deferNote}
							onChange={event => setDeferNote(event.target.value)}
							disabled={isPending}
							placeholder='Например: попросил перенести на 15-е'
						/>

						{deferError ? <p className={styles.error}>{deferError}</p> : null}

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
