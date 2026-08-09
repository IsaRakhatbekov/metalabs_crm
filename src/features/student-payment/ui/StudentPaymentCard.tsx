'use client'

/** Блок оплаты студента: план (постоянный / временный), история, опционально фиксация. */

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import {
	addPaymentRecordAction,
	resolveEffectivePaymentAmount,
	updatePaymentAction,
	type PaymentFull,
	type PaymentMethod,
	type PaymentRecord,
	type PaymentScheduleItem,
	type PaymentStatus,
} from '@/entities/payment'
import { parseAmount } from '@/shared/lib/parseAmount'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { Select } from '@/shared/ui/Select'
import styles from './StudentPaymentCard.module.scss'

const STATUS_LABEL: Record<PaymentStatus, string> = {
	paid: 'Оплачено',
	due: 'К оплате',
	overdue: 'Просрочено',
}

const METHOD_LABEL: Record<PaymentMethod, string> = {
	cash: 'Наличные',
	online: 'Онлайн',
}

const METHOD_OPTIONS = [
	{ value: 'cash', label: 'Наличные' },
	{ value: 'online', label: 'Онлайн' },
]

type AmountMode = 'permanent' | 'temporary'

export type StudentPaymentCardProps = {
	payment: PaymentFull
	/** Ежемесячная цена группы; null если группы нет */
	groupPrice: number | null
	/** Можно фиксировать факт оплаты (менеджер) */
	canRecord?: boolean
	/** id пользователя, кто фиксирует оплату */
	recordedBy?: string
	/** Имя студента — для шапки модалки фиксации оплаты */
	studentName?: string
	/** Дата на момент рендера страницы (сервер) — баланс/скидка считаются от неё, чтобы не разойтись с SSR */
	today: string
}

type TabId = 'upcoming' | 'history'
type SuccessKind = 'plan' | 'record' | null

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

/** Дата: 1 июл 2026 */
function formatDisplayDate(value: string): string {
	const date = new Date(`${value}T12:00:00`)
	if (Number.isNaN(date.getTime())) return value

	return date.toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	})
}

/** YYYY-MM → MM.YYYY */
function formatMonthKey(monthKey: string): string {
	const [year, month] = monthKey.split('-')
	if (!year || !month) return monthKey
	return `${month}.${year}`
}

const PAYMENT_DAYS = Array.from({ length: 28 }, (_, index) => index + 1)

function monthPrefix(date: string): string {
	return date.slice(0, 7)
}

/** date + N месяцев, тот же день (если есть) */
function addMonthsToDate(dateValue: string, monthsToAdd: number): string {
	const [year, month, day] = dateValue.split('-').map(Number)
	const date = new Date(year, month - 1 + monthsToAdd, day)
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Последний день месяца YYYY-MM */
function lastDayOfMonthKey(monthKey: string): string {
	const [year, month] = monthKey.split('-').map(Number)
	const date = new Date(year, month, 0)
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** YYYY-MM → первое число этого месяца (для DateField, день не важен) */
function monthKeyToDate(monthKey: string): string {
	return `${monthKey}-01`
}

function PaymentRow({
	dateLabel,
	amount,
	amountHint,
	sideLabel,
	sideValue,
	tone = 'neutral',
	receiptUrl,
	note,
}: {
	dateLabel: string
	amount: string
	/** Мелкая подпись под суммой — напр. "Внесено X из Y" при частичной оплате. */
	amountHint?: string
	sideLabel: string
	sideValue: string
	tone?: 'neutral' | 'ok' | 'warn' | 'danger'
	receiptUrl?: string | null
	note?: string | null
}) {
	return (
		<li
			className={[
				styles.row,
				tone === 'ok' ? styles.rowOk : '',
				tone === 'warn' ? styles.rowWarn : '',
				tone === 'danger' ? styles.rowDanger : '',
			]
				.filter(Boolean)
				.join(' ')}
		>
			<div className={styles.rail} aria-hidden>
				<span className={styles.dot} />
			</div>

			<div className={styles.cell}>
				<span className={styles.cellLabel}>Дата</span>
				<strong className={styles.cellValue}>{dateLabel}</strong>
			</div>

			<div className={[styles.cell, styles.cellCenter].join(' ')}>
				<span className={styles.cellLabel}>Сумма</span>
				<strong className={styles.cellValue}>{amount}</strong>
				{amountHint ? (
					<span className={styles.amountHint}>{amountHint}</span>
				) : null}
			</div>

			<div className={[styles.cell, styles.cellEnd].join(' ')}>
				<span className={styles.cellLabel}>{sideLabel}</span>
				<strong className={styles.cellValue}>{sideValue}</strong>
			</div>

			{note ? (
				<span className={styles.noteMark} title={note} aria-label={`Комментарий: ${note}`} />
			) : null}

			{receiptUrl ? (
				<a
					href={receiptUrl}
					target='_blank'
					rel='noreferrer'
					className={styles.receiptThumb}
				>
					<img src={receiptUrl} alt='Чек оплаты' />
				</a>
			) : null}
		</li>
	)
}

function statusTone(status: PaymentStatus): 'ok' | 'warn' | 'danger' {
	if (status === 'paid') return 'ok'
	if (status === 'overdue') return 'danger'
	return 'warn'
}

function planBadgeLabel(
	source: 'schedule' | 'temp' | 'group' | 'individual',
	tempUntilMonth: string | null,
): string {
	if (source === 'schedule') return 'Индивидуальный график'
	if (source === 'temp' && tempUntilMonth) {
		return `Скидка до ${formatMonthKey(tempUntilMonth)}`
	}
	if (source === 'individual') return 'Индивидуально'
	return 'План группы'
}

export function StudentPaymentCard({
	payment,
	groupPrice,
	canRecord = false,
	recordedBy,
	studentName,
	today,
}: StudentPaymentCardProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [isEditing, setIsEditing] = useState(false)
	const [isRecording, setIsRecording] = useState(false)
	const [isDeferring, setIsDeferring] = useState(false)
	const [deferToDate, setDeferToDate] = useState('')
	const [deferNote, setDeferNote] = useState('')
	const [deferError, setDeferError] = useState<string | null>(null)
	const [tab, setTab] = useState<TabId>('upcoming')
	const [mode, setMode] = useState<AmountMode>('permanent')
	const [amount, setAmount] = useState(String(payment.amount))
	const [recordAmount, setRecordAmount] = useState(String(payment.amount))
	const [paidAt, setPaidAt] = useState(today)
	const [method, setMethod] = useState<PaymentMethod>('cash')
	const [recordNote, setRecordNote] = useState('')
	const [recordReceipt, setRecordReceipt] = useState<{
		name: string
		url: string
	} | null>(null)
	const receiptInputRef = useRef<HTMLInputElement>(null)
	const [tempUntilDate, setTempUntilDate] = useState('')
	const [paymentDay, setPaymentDay] = useState(payment.paymentDay)
	const [error, setError] = useState<string | null>(null)
	const [successKind, setSuccessKind] = useState<SuccessKind>(null)
	const [isSchedule, setIsSchedule] = useState(false)
	const [scheduleRows, setScheduleRows] = useState<
		{ key: string; date: string; amount: string }[]
	>([])
	const [scheduleError, setScheduleError] = useState<string | null>(null)
	const [alreadyPaidInput, setAlreadyPaidInput] = useState('')
	const [remainderInput, setRemainderInput] = useState('')
	const [monthsCountInput, setMonthsCountInput] = useState('')

	const resolved = resolveEffectivePaymentAmount(
		payment,
		groupPrice,
		payment.nextPlannedDate,
	)
	const baseAfterTemp =
		payment.followsGroupPrice && groupPrice != null && groupPrice > 0
			? groupPrice
			: payment.amount
	const tempActiveNow =
		resolveEffectivePaymentAmount(payment, groupPrice, today).source === 'temp'
	const canRecordNow =
		canRecord && payment.status !== 'paid' && Boolean(recordedBy)
	const canDeferNow = canRecord && Boolean(recordedBy)

	const paidThisMonth = payment.history
		.filter(record => monthPrefix(record.paidAt) === monthPrefix(today))
		.reduce((sum, record) => sum + record.amount, 0)
	const balanceDue = Math.max(0, resolved.amount - paidThisMonth)
	const isPartialThisMonth = paidThisMonth > 0 && balanceDue > 0

	const scheduleStatusRows = (payment.schedule ?? [])
		.slice()
		.sort((a, b) => a.month.localeCompare(b.month))
		.map(item => {
			const paidForMonth = payment.history
				.filter(record => monthPrefix(record.paidAt) === item.month)
				.reduce((sum, record) => sum + record.amount, 0)
			const kind: 'paid' | 'awaiting' | 'overdue' =
				paidForMonth >= item.amount
					? 'paid'
					: item.month < monthPrefix(today)
						? 'overdue'
						: 'awaiting'
			return { ...item, kind }
		})

	useEffect(() => {
		setAmount(
			String(
				payment.tempAmount != null && payment.tempUntilMonth
					? payment.tempAmount
					: payment.amount,
			),
		)
		setPaymentDay(payment.paymentDay)
		setTempUntilDate(
			payment.tempUntilMonth ? lastDayOfMonthKey(payment.tempUntilMonth) : '',
		)
		setMode(
			payment.tempAmount != null && payment.tempUntilMonth
				? 'temporary'
				: 'permanent',
		)
		setError(null)
	}, [payment])

	useEffect(() => {
		if (!successKind) return

		const timer = window.setTimeout(() => {
			setSuccessKind(null)
		}, 2800)

		return () => window.clearTimeout(timer)
	}, [successKind])

	const historyNewestFirst = [...payment.history].sort((a, b) =>
		b.paidAt.localeCompare(a.paidAt),
	)

	const resetForm = () => {
		setAmount(
			String(
				payment.tempAmount != null && payment.tempUntilMonth
					? payment.tempAmount
					: payment.amount,
			),
		)
		setPaymentDay(payment.paymentDay)
		setTempUntilDate(
			payment.tempUntilMonth ? lastDayOfMonthKey(payment.tempUntilMonth) : '',
		)
		setMode(
			payment.tempAmount != null && payment.tempUntilMonth
				? 'temporary'
				: 'permanent',
		)
		setError(null)
	}

	const handleSave = () => {
		const nextAmount = parseAmount(amount)

		if (nextAmount == null) {
			setError('Сумма должна быть больше 0')
			return
		}

		if (!Number.isInteger(paymentDay) || paymentDay < 1 || paymentDay > 28) {
			setError('Выберите день оплаты')
			return
		}

		if (mode === 'temporary' && (!tempUntilDate || tempUntilDate < today)) {
			setError('Выберите дату окончания скидки')
			return
		}

		setError(null)

		startTransition(async () => {
			try {
				const updated =
					mode === 'temporary'
						? await updatePaymentAction(payment.id, {
								tempAmount: nextAmount,
								tempUntilMonth: monthPrefix(tempUntilDate),
								paymentDay,
							})
						: await updatePaymentAction(payment.id, {
								amount: nextAmount,
								followsGroupPrice: false,
								paymentDay,
							})

				if (!updated) {
					setError('Не удалось сохранить')
					return
				}

				setIsEditing(false)
				setSuccessKind('plan')
				router.refresh()
			} catch {
				setError('Не удалось сохранить')
			}
		})
	}

	const handleClearTemp = () => {
		setError(null)
		startTransition(async () => {
			try {
				const updated = await updatePaymentAction(payment.id, {
					tempAmount: null,
					tempUntilMonth: null,
				})

				if (!updated) {
					setError('Не удалось снять скидку')
					return
				}

				setSuccessKind('plan')
				router.refresh()
			} catch {
				setError('Не удалось снять скидку')
			}
		})
	}

	const handleReturnToGroup = () => {
		if (groupPrice == null || groupPrice <= 0) {
			setError('У группы нет цены')
			return
		}

		setError(null)
		startTransition(async () => {
			try {
				const updated = await updatePaymentAction(payment.id, {
					amount: groupPrice,
					followsGroupPrice: true,
					tempAmount: null,
					tempUntilMonth: null,
					paymentDay,
				})

				if (!updated) {
					setError('Не удалось вернуть к плану группы')
					return
				}

				setIsEditing(false)
				setSuccessKind('plan')
				router.refresh()
			} catch {
				setError('Не удалось вернуть к плану группы')
			}
		})
	}

	const openRecord = () => {
		setRecordAmount(String(balanceDue > 0 ? balanceDue : resolved.amount))
		setPaidAt(todayValue())
		setMethod('cash')
		setRecordNote('')
		clearRecordReceipt()
		setError(null)
		setIsRecording(true)
	}

	const closeRecord = () => {
		setIsRecording(false)
		clearRecordReceipt()
		setError(null)
	}

	const clearRecordReceipt = () => {
		setRecordReceipt(previous => {
			if (previous?.url.startsWith('blob:')) {
				URL.revokeObjectURL(previous.url)
			}
			return null
		})
	}

	const handleReceiptSelected = (files: FileList | null) => {
		const file = files?.[0]
		if (!file) return
		clearRecordReceipt()
		setRecordReceipt({ name: file.name, url: URL.createObjectURL(file) })
	}

	const handleRecord = () => {
		if (!recordedBy) {
			setError('Нет доступа')
			return
		}

		const nextAmount = parseAmount(recordAmount)

		if (nextAmount == null) {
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
				const updated = await addPaymentRecordAction(payment.id, {
					amount: nextAmount,
					paidAt,
					method,
					recordedBy,
					note: recordNote.trim() ? recordNote.trim() : null,
					dueAmountHint: resolved.amount,
					receiptUrl: recordReceipt?.url ?? null,
				})

				if (!updated) {
					setError('Не удалось зафиксировать оплату')
					return
				}

				closeRecord()
				setSuccessKind('record')
				router.refresh()
			} catch {
				setError('Не удалось зафиксировать оплату')
			}
		})
	}

	const openDefer = () => {
		setDeferToDate('')
		setDeferNote('')
		setDeferError(null)
		setIsDeferring(true)
	}

	const closeDefer = () => {
		setIsDeferring(false)
		setDeferError(null)
	}

	const handleDefer = () => {
		if (!recordedBy) {
			setDeferError('Нет доступа')
			return
		}

		if (!/^\d{4}-\d{2}-\d{2}$/.test(deferToDate)) {
			setDeferError('Выберите новую дату оплаты')
			return
		}

		setDeferError(null)

		startTransition(async () => {
			try {
				const updated = await updatePaymentAction(payment.id, {
					nextPlannedDate: deferToDate,
					activeDeferral: {
						fromDate: payment.nextPlannedDate,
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

				closeDefer()
				setSuccessKind('plan')
				router.refresh()
			} catch {
				setDeferError('Не удалось сохранить отсрочку')
			}
		})
	}

	const openSchedule = () => {
		const rows =
			payment.schedule && payment.schedule.length > 0
				? payment.schedule
						.slice()
						.sort((a, b) => a.month.localeCompare(b.month))
						.map(item => ({
							key: item.id,
							date: monthKeyToDate(item.month),
							amount: String(item.amount),
						}))
				: [{ key: `row-${Date.now()}`, date: '', amount: '' }]

		setScheduleRows(rows)
		setScheduleError(null)
		setAlreadyPaidInput('')
		setRemainderInput('')
		setMonthsCountInput('')
		setIsSchedule(true)
	}

	const closeSchedule = () => {
		setIsSchedule(false)
		setScheduleError(null)
	}

	const addScheduleRow = () => {
		setScheduleRows(rows => [
			...rows,
			{ key: `row-${Date.now()}-${rows.length}`, date: '', amount: '' },
		])
	}

	const removeScheduleRow = (key: string) => {
		setScheduleRows(rows => rows.filter(row => row.key !== key))
	}

	const updateScheduleRow = (
		key: string,
		patch: Partial<{ date: string; amount: string }>,
	) => {
		setScheduleRows(rows =>
			rows.map(row => (row.key === key ? { ...row, ...patch } : row)),
		)
	}

	const scheduleTotal = scheduleRows.reduce((sum, row) => {
		const value = parseAmount(row.amount)
		return sum + (value ?? 0)
	}, 0)

	const alreadyPaidAmount = parseAmount(alreadyPaidInput)
	const remainderAmount = parseAmount(remainderInput)
	const monthsCount = Number(monthsCountInput)
	const isMonthsCountValid =
		Number.isInteger(monthsCount) && monthsCount >= 1 && monthsCount <= 36
	const perMonthPreview =
		remainderAmount != null && isMonthsCountValid
			? Math.round(remainderAmount / monthsCount)
			: null
	const agreedTotal =
		alreadyPaidAmount != null && remainderAmount != null
			? alreadyPaidAmount + remainderAmount
			: null

	/** Делит остаток на N месяцев поровну (остаток от деления уходит в последние месяцы). */
	const handleDistribute = () => {
		if (remainderAmount == null) {
			setScheduleError('Укажите остаток больше 0')
			return
		}
		if (!isMonthsCountValid) {
			setScheduleError('Укажите количество месяцев (от 1 до 36)')
			return
		}

		setScheduleError(null)

		const base = Math.floor(remainderAmount / monthsCount)
		const extra = remainderAmount - base * monthsCount

		const rows = Array.from({ length: monthsCount }, (_, index) => ({
			key: `row-${Date.now()}-${index}`,
			date: addMonthsToDate(todayValue(), index),
			amount: String(base + (index >= monthsCount - extra ? 1 : 0)),
		}))

		setScheduleRows(rows)
	}

	const handleSaveSchedule = () => {
		if (!recordedBy) {
			setScheduleError('Нет доступа')
			return
		}

		if (scheduleRows.length === 0) {
			setScheduleError('Добавьте хотя бы один месяц')
			return
		}

		const items: PaymentScheduleItem[] = []
		const seenMonths = new Set<string>()

		for (const row of scheduleRows) {
			if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
				setScheduleError('Укажите месяц для каждой строки')
				return
			}

			const rowAmount = parseAmount(row.amount)
			if (rowAmount == null) {
				setScheduleError('Сумма должна быть больше 0 в каждой строке')
				return
			}

			const month = monthPrefix(row.date)
			if (seenMonths.has(month)) {
				setScheduleError(`Месяц ${formatMonthKey(month)} указан дважды`)
				return
			}
			seenMonths.add(month)
			items.push({ id: row.key, month, amount: rowAmount })
		}

		setScheduleError(null)

		const earliestMonth = items
			.map(item => item.month)
			.sort((a, b) => a.localeCompare(b))[0]
		const dayValue = String(payment.paymentDay).padStart(2, '0')

		startTransition(async () => {
			try {
				const updated = await updatePaymentAction(payment.id, {
					schedule: items,
					// Ближайший платёж (сводка вверху) должен указывать на первый
					// месяц нового графика, а не оставаться на старой дате —
					// иначе график сохранён, а "Ближайший платёж" показывает
					// прошлый долг/скидку, которых уже нет в этом плане.
					nextPlannedDate: `${earliestMonth}-${dayValue}`,
				})

				if (!updated) {
					setScheduleError('Не удалось сохранить график')
					return
				}

				closeSchedule()
				setSuccessKind('plan')
				router.refresh()
			} catch {
				setScheduleError('Не удалось сохранить график')
			}
		})
	}

	const handleClearSchedule = () => {
		setScheduleError(null)

		startTransition(async () => {
			try {
				const updated = await updatePaymentAction(payment.id, {
					schedule: null,
				})

				if (!updated) {
					setScheduleError('Не удалось убрать график')
					return
				}

				closeSchedule()
				setSuccessKind('plan')
				router.refresh()
			} catch {
				setScheduleError('Не удалось убрать график')
			}
		})
	}

	const successOverlay = successKind ? (
		<div className={styles.successOverlay} role='status' aria-live='polite'>
			<div className={styles.successCard}>
				<span className={styles.successMark} aria-hidden>
					✓
				</span>
				<p className={styles.successTitle}>Сохранено</p>
				<p className={styles.successText}>
					{successKind === 'record'
						? 'Оплата зафиксирована'
						: 'Условия оплаты обновлены'}
				</p>
			</div>
		</div>
	) : null

	const previewUntil = mode === 'temporary' && tempUntilDate
		? monthPrefix(tempUntilDate)
		: null

	const recordModal = (
		<Modal
			open={isRecording}
			onClose={closeRecord}
			title='Зафиксировать оплату'
		>
			<div className={styles.modalStudent}>
				{studentName ? (
					<p className={styles.modalStudentName}>{studentName}</p>
				) : null}
				<p className={styles.modalStudentMeta}>
					{isPartialThisMonth
						? `План ${formatMoney(resolved.amount)} · внесено ${formatMoney(paidThisMonth)} · осталось ${formatMoney(balanceDue)}`
						: `План ${formatMoney(resolved.amount)}`}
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
						value={recordAmount}
						onChange={event => setRecordAmount(event.target.value)}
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
					value={recordNote}
					onChange={event => setRecordNote(event.target.value)}
					disabled={isPending}
					placeholder='Например: оплатил частично, остаток позже'
				/>

				<div className={styles.receiptField}>
					<span className={styles.receiptLabel}>Чек (необязательно)</span>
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
					{recordReceipt ? (
						<div className={styles.receiptPreview}>
							<img src={recordReceipt.url} alt='' />
							<span className={styles.receiptName}>{recordReceipt.name}</span>
							<Button
								variant='secondary'
								onClick={clearRecordReceipt}
								disabled={isPending}
							>
								Убрать
							</Button>
						</div>
					) : (
						<Button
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
					<Button type='submit' disabled={isPending}>
						{isPending ? 'Сохранение…' : 'Зафиксировать'}
					</Button>
				</div>
			</form>
		</Modal>
	)

	const deferModal = (
		<Modal open={isDeferring} onClose={closeDefer} title='Отсрочить оплату'>
			{studentName ? (
				<p className={styles.modalStudentName}>{studentName}</p>
			) : null}

			<form
				className={styles.form}
				onSubmit={event => {
					event.preventDefault()
					handleDefer()
				}}
			>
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
		</Modal>
	)

	const scheduleModal = (
		<Modal
			open={isSchedule}
			onClose={closeSchedule}
			title='Индивидуальный график оплаты'
		>
			{studentName ? (
				<p className={styles.scheduleStudentName}>{studentName}</p>
			) : null}

			<div className={styles.scheduleForm}>
				<div className={styles.scheduleCalc}>
					<p className={styles.scheduleSectionTitle}>Уже оплатил часть?</p>
					<Input
						label='Уже внесено'
						type='text'
						inputMode='numeric'
						value={alreadyPaidInput}
						onChange={event => setAlreadyPaidInput(event.target.value)}
						disabled={isPending}
					/>

					<p className={styles.scheduleSectionTitle}>Распределить остаток</p>
					<Input
						label='Остаток к оплате'
						type='text'
						inputMode='numeric'
						value={remainderInput}
						onChange={event => setRemainderInput(event.target.value)}
						disabled={isPending}
					/>
					<Input
						label='На сколько месяцев разбить'
						type='text'
						inputMode='numeric'
						value={monthsCountInput}
						onChange={event => setMonthsCountInput(event.target.value)}
						disabled={isPending}
					/>

					{perMonthPreview != null ? (
						<p className={styles.scheduleCalcHint}>
							Поровну: {formatMoney(perMonthPreview)} в месяц
						</p>
					) : null}

					<Button
						type='button'
						variant='secondary'
						onClick={handleDistribute}
						disabled={isPending}
					>
						Разбить по месяцам
					</Button>

					{agreedTotal != null ? (
						<p className={styles.scheduleCalcTotal}>
							Итого по договорённости: {formatMoney(agreedTotal)}
						</p>
					) : null}
				</div>

				<p className={styles.scheduleSectionTitle}>По месяцам</p>

				<ul className={styles.scheduleRows}>
					{scheduleRows.map((row, index) => (
						<li key={row.key} className={styles.scheduleRow}>
							<p className={styles.scheduleRowNumber}>Месяц {index + 1}</p>
							<DateField
								label='Месяц'
								value={row.date}
								onChange={value => updateScheduleRow(row.key, { date: value })}
							/>
							<Input
								label='Сумма'
								type='text'
								inputMode='numeric'
								value={row.amount}
								onChange={event =>
									updateScheduleRow(row.key, { amount: event.target.value })
								}
								disabled={isPending}
							/>
							<Button
								type='button'
								variant='secondary'
								onClick={() => removeScheduleRow(row.key)}
								disabled={isPending || scheduleRows.length === 1}
							>
								Убрать этот месяц
							</Button>
						</li>
					))}
				</ul>

				<Button
					type='button'
					variant='secondary'
					onClick={addScheduleRow}
					disabled={isPending}
				>
					+ Добавить месяц
				</Button>

				<p className={styles.scheduleTotal}>
					Итого по графику: {formatMoney(scheduleTotal)}
				</p>

				{scheduleError ? <p className={styles.error}>{scheduleError}</p> : null}

				<div className={styles.modalActions}>
					{payment.schedule && payment.schedule.length > 0 ? (
						<Button
							type='button'
							variant='secondary'
							onClick={handleClearSchedule}
							disabled={isPending}
						>
							Убрать график
						</Button>
					) : null}
					<Button
						type='button'
						variant='secondary'
						onClick={closeSchedule}
						disabled={isPending}
					>
						Отмена
					</Button>
					<Button type='button' onClick={handleSaveSchedule} disabled={isPending}>
						{isPending ? 'Сохранение…' : 'Сохранить график'}
					</Button>
				</div>
			</div>
		</Modal>
	)

	if (isEditing) {
		return (
			<section className={styles.card}>
				{successOverlay}
				<header className={styles.head}>
					<h2 className={styles.title}>Оплата</h2>
					<div className={styles.actions}>
						<Button
							variant='secondary'
							onClick={() => {
								resetForm()
								setIsEditing(false)
							}}
							disabled={isPending}
						>
							Отмена
						</Button>
						<Button onClick={handleSave} disabled={isPending}>
							{isPending ? 'Сохранение…' : 'Сохранить'}
						</Button>
					</div>
				</header>

				<form
					className={styles.form}
					onSubmit={event => {
						event.preventDefault()
						handleSave()
					}}
				>
					<div
						className={styles.modeSwitch}
						role='group'
						aria-label='Тип изменения'
					>
						<button
							type='button'
							className={[
								styles.modeButton,
								mode === 'permanent' ? styles.modeButtonActive : '',
							]
								.filter(Boolean)
								.join(' ')}
							aria-pressed={mode === 'permanent'}
							disabled={isPending}
							onClick={() => {
								setMode('permanent')
								setAmount(String(payment.amount))
							}}
						>
							На всё обучение
						</button>
						<button
							type='button'
							className={[
								styles.modeButton,
								mode === 'temporary' ? styles.modeButtonActive : '',
							]
								.filter(Boolean)
								.join(' ')}
							aria-pressed={mode === 'temporary'}
							disabled={isPending}
							onClick={() => {
								setMode('temporary')
								setAmount(
									String(
										payment.tempAmount ??
											Math.max(
												1000,
												Math.round((groupPrice ?? payment.amount) * 0.7),
											),
									),
								)
								if (!tempUntilDate) {
									setTempUntilDate(addMonthsToDate(today, 2))
								}
							}}
						>
							Скидка до даты
						</button>
					</div>

					{mode === 'temporary' && previewUntil ? (
						<p className={styles.modeHint}>
							До {formatMonthKey(previewUntil)} · затем{' '}
							{formatMoney(baseAfterTemp)}
						</p>
					) : null}

					<div className={styles.formRow}>
						<div className={styles.amountStack}>
							<Input
								label={
									mode === 'temporary'
										? 'Сумма со скидкой'
										: 'Сумма на всё обучение'
								}
								type='text'
								inputMode='numeric'
								value={amount}
								onChange={event => setAmount(event.target.value)}
								disabled={isPending}
							/>

							{mode === 'temporary' ? (
								<div className={styles.durationField}>
									<DateField
										label='Скидка действует до'
										value={tempUntilDate}
										onChange={setTempUntilDate}
									/>
								</div>
							) : null}
						</div>

						{mode === 'permanent' ? (
							<div className={styles.dayField}>
								<span className={styles.dayLabel}>
									Оплата каждый месяц N-го числа
								</span>
								<div
									className={styles.dayGrid}
									role='group'
									aria-label='День оплаты'
								>
									{PAYMENT_DAYS.map(day => (
										<button
											key={day}
											type='button'
											className={[
												styles.dayButton,
												paymentDay === day ? styles.dayButtonActive : '',
											]
												.filter(Boolean)
												.join(' ')}
											aria-pressed={paymentDay === day}
											disabled={isPending}
											onClick={() => setPaymentDay(day)}
										>
											{day}
										</button>
									))}
								</div>
								<p className={styles.dayHint}>
									Оплата каждый месяц {paymentDay}-го числа. Или выберите дату:
								</p>
								<DateField
									value=''
									placeholder='Выбрать через календарь'
									onChange={next => {
										const day = Number(next.slice(8, 10))
										if (Number.isInteger(day) && day >= 1 && day <= 28) {
											setPaymentDay(day)
										}
									}}
								/>
							</div>
						) : null}
					</div>

					{groupPrice != null && groupPrice > 0 ? (
						<p className={styles.groupPriceNote}>
							План группы: {formatMoney(groupPrice)}
						</p>
					) : null}

					<div className={styles.editExtras}>
						{tempActiveNow ? (
							<Button
								type='button'
								variant='secondary'
								onClick={handleClearTemp}
								disabled={isPending}
							>
								Снять скидку
							</Button>
						) : null}
						{!payment.followsGroupPrice &&
						groupPrice != null &&
						groupPrice > 0 ? (
							<Button
								type='button'
								variant='secondary'
								onClick={handleReturnToGroup}
								disabled={isPending}
							>
								Вернуть к плану группы
							</Button>
						) : null}
					</div>

					{error ? <p className={styles.error}>{error}</p> : null}
				</form>
			</section>
		)
	}

	return (
		<section className={styles.card}>
			{successOverlay}
			<header className={styles.head}>
				<h2 className={styles.title}>Оплата</h2>
				<div className={styles.actions}>
					<Button
						variant='secondary'
						onClick={() => {
							resetForm()
							setIsEditing(true)
						}}
					>
						Изменить оплату
					</Button>
					{canRecord ? (
						<Button variant='secondary' onClick={openSchedule}>
							{payment.schedule && payment.schedule.length > 0
								? 'Изменить график'
								: 'Индивидуальный график'}
						</Button>
					) : null}
					{canDeferNow ? (
						<Button variant='secondary' onClick={openDefer}>
							Отсрочить
						</Button>
					) : null}
					{canRecordNow ? (
						<Button onClick={openRecord}>Зафиксировать оплату</Button>
					) : null}
				</div>
			</header>

			<div className={styles.tabs} role='tablist' aria-label='Разделы оплаты'>
				<button
					type='button'
					role='tab'
					aria-selected={tab === 'upcoming'}
					className={[styles.tab, tab === 'upcoming' ? styles.tabActive : '']
						.filter(Boolean)
						.join(' ')}
					onClick={() => setTab('upcoming')}
				>
					Ближайший платёж
				</button>
				<button
					type='button'
					role='tab'
					aria-selected={tab === 'history'}
					className={[styles.tab, tab === 'history' ? styles.tabActive : '']
						.filter(Boolean)
						.join(' ')}
					onClick={() => setTab('history')}
				>
					История
					{historyNewestFirst.length > 0 ? (
						<span className={styles.tabCount}>{historyNewestFirst.length}</span>
					) : null}
				</button>
			</div>

			{tab === 'upcoming' ? (
				<div className={styles.panel}>
					<div className={styles.panelHead}>
						<span
							className={[
								styles.statusBadge,
								styles[`status_${payment.status}`],
							].join(' ')}
						>
							{STATUS_LABEL[payment.status]}
						</span>
						<span
							className={[
								styles.planBadge,
								resolved.source === 'schedule' || resolved.source === 'individual'
									? styles.planBadgeIndividual
									: resolved.source === 'temp'
										? styles.planBadgeTemp
										: styles.planBadgeGroup,
							].join(' ')}
						>
							{planBadgeLabel(resolved.source, resolved.tempUntilMonth)}
						</span>
						{payment.activeDeferral && payment.activeDeferral.toDate >= today ? (
							<span
								className={[styles.planBadge, styles.planBadgeTemp].join(' ')}
								title={payment.activeDeferral.note ?? undefined}
							>
								Отсрочка с {formatDisplayDate(payment.activeDeferral.fromDate)} на{' '}
								{formatDisplayDate(payment.activeDeferral.toDate)}
							</span>
						) : null}
					</div>

					<ul className={styles.timeline}>
						<PaymentRow
							dateLabel={formatDisplayDate(payment.nextPlannedDate)}
							amount={formatMoney(isPartialThisMonth ? balanceDue : resolved.amount)}
							amountHint={
								isPartialThisMonth
									? `Внесено ${formatMoney(paidThisMonth)} из ${formatMoney(resolved.amount)}`
									: undefined
							}
							sideLabel='Оплата'
							sideValue={`Ежемесячно ${payment.paymentDay}-го числа`}
							tone={statusTone(payment.status)}
						/>
					</ul>

					{resolved.source === 'temp' ? (
						<p className={styles.afterTempNote}>
							После {formatMonthKey(resolved.tempUntilMonth ?? '')}:{' '}
							{formatMoney(baseAfterTemp)}
							{payment.followsGroupPrice ? ' (план группы)' : ' (индивидуально)'}
						</p>
					) : null}

					{scheduleStatusRows.length > 0 ? (
						<div className={styles.scheduleView}>
							<p className={styles.scheduleViewTitle}>Индивидуальный график</p>
							<ul className={styles.scheduleViewList}>
								{scheduleStatusRows.map(row => (
									<li
										key={row.id}
										className={[
											styles.scheduleViewRow,
											styles[`scheduleViewRow_${row.kind}`],
										].join(' ')}
									>
										<span>{formatMonthKey(row.month)}</span>
										<span>{formatMoney(row.amount)}</span>
										<span className={styles.scheduleViewStatus}>
											{row.kind === 'paid'
												? 'Оплачено'
												: row.kind === 'overdue'
													? 'Просрочено'
													: 'Ожидается'}
										</span>
									</li>
								))}
							</ul>
						</div>
					) : null}
				</div>
			) : (
				<div className={styles.panel}>
					{historyNewestFirst.length === 0 ? (
						<p className={styles.empty}>Нет записей</p>
					) : (
						<ul className={styles.timeline}>
							{historyNewestFirst.map((record: PaymentRecord) => (
								<PaymentRow
									key={record.id}
									dateLabel={formatDisplayDate(record.paidAt)}
									amount={formatMoney(record.amount)}
									sideLabel='Способ'
									sideValue={METHOD_LABEL[record.method]}
									tone='ok'
									receiptUrl={record.receiptUrl}
								note={record.note}
								/>
							))}
						</ul>
					)}
				</div>
			)}

			{error && !isRecording ? <p className={styles.error}>{error}</p> : null}
			{canRecord ? recordModal : null}
			{canRecord ? deferModal : null}
			{canRecord ? scheduleModal : null}
		</section>
	)
}
