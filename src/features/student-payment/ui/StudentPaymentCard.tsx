'use client'

/** Блок оплаты студента: план (постоянный / временный), история, опционально фиксация. */

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import {
	addPaymentRecordAction,
	resolveEffectivePaymentAmount,
	updatePaymentAction,
	type PaymentFull,
	type PaymentMethod,
	type PaymentRecord,
	type PaymentStatus,
} from '@/entities/payment'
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
	source: 'temp' | 'group' | 'individual',
	tempUntilMonth: string | null,
): string {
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
	const [tempUntilDate, setTempUntilDate] = useState('')
	const [paymentDay, setPaymentDay] = useState(payment.paymentDay)
	const [error, setError] = useState<string | null>(null)
	const [successKind, setSuccessKind] = useState<SuccessKind>(null)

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

	const parseAmount = (raw: string): number | null => {
		const nextAmount = Number(raw.replace(/\s/g, '').replace(',', '.'))
		if (!Number.isFinite(nextAmount) || nextAmount <= 0) return null
		return nextAmount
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
		setError(null)
		setIsRecording(true)
	}

	const closeRecord = () => {
		setIsRecording(false)
		setError(null)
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
								resolved.source === 'temp'
									? styles.planBadgeTemp
									: resolved.source === 'individual'
										? styles.planBadgeIndividual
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
		</section>
	)
}
