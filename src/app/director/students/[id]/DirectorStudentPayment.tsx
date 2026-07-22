'use client'

/** Блок оплаты в профиле студента у директора: ближайший платёж + история. */

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import {
	updatePaymentAction,
	type PaymentFull,
	type PaymentMethod,
	type PaymentRecord,
	type PaymentStatus,
} from '@/entities/payment'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import styles from './DirectorStudentPayment.module.scss'

const STATUS_LABEL: Record<PaymentStatus, string> = {
	paid: 'Оплачено',
	due: 'К оплате',
	overdue: 'Просрочено',
}

const METHOD_LABEL: Record<PaymentMethod, string> = {
	cash: 'Наличные',
	online: 'Онлайн',
}

type DirectorStudentPaymentProps = {
	payment: PaymentFull
}

type TabId = 'upcoming' | 'history'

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

const PAYMENT_DAYS = Array.from({ length: 28 }, (_, index) => index + 1)

function PaymentRow({
	dateLabel,
	amount,
	sideLabel,
	sideValue,
	tone = 'neutral',
}: {
	dateLabel: string
	amount: string
	sideLabel: string
	sideValue: string
	tone?: 'neutral' | 'ok' | 'warn' | 'danger'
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
			</div>

			<div className={[styles.cell, styles.cellEnd].join(' ')}>
				<span className={styles.cellLabel}>{sideLabel}</span>
				<strong className={styles.cellValue}>{sideValue}</strong>
			</div>
		</li>
	)
}

function statusTone(status: PaymentStatus): 'ok' | 'warn' | 'danger' {
	if (status === 'paid') return 'ok'
	if (status === 'overdue') return 'danger'
	return 'warn'
}

export function DirectorStudentPayment({ payment }: DirectorStudentPaymentProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [isEditing, setIsEditing] = useState(false)
	const [tab, setTab] = useState<TabId>('upcoming')
	const [amount, setAmount] = useState(String(payment.amount))
	const [paymentDay, setPaymentDay] = useState(payment.paymentDay)
	const [error, setError] = useState<string | null>(null)
	const [showSuccess, setShowSuccess] = useState(false)

	useEffect(() => {
		setAmount(String(payment.amount))
		setPaymentDay(payment.paymentDay)
		setError(null)
	}, [payment])

	useEffect(() => {
		if (!showSuccess) return

		const timer = window.setTimeout(() => {
			setShowSuccess(false)
		}, 2800)

		return () => window.clearTimeout(timer)
	}, [showSuccess])

	const historyNewestFirst = [...payment.history].sort((a, b) =>
		b.paidAt.localeCompare(a.paidAt),
	)

	const resetForm = () => {
		setAmount(String(payment.amount))
		setPaymentDay(payment.paymentDay)
		setError(null)
	}

	const handleSave = () => {
		const nextAmount = Number(amount.replace(/\s/g, '').replace(',', '.'))

		if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
			setError('Сумма должна быть больше 0')
			return
		}

		if (!Number.isInteger(paymentDay) || paymentDay < 1 || paymentDay > 28) {
			setError('Выберите день оплаты')
			return
		}

		setError(null)

		startTransition(async () => {
			try {
				const updated = await updatePaymentAction(payment.id, {
					amount: nextAmount,
					paymentDay,
				})

				if (!updated) {
					setError('Не удалось сохранить')
					return
				}

				setIsEditing(false)
				setShowSuccess(true)
				router.refresh()
			} catch {
				setError('Не удалось сохранить')
			}
		})
	}

	const successOverlay = showSuccess ? (
		<div className={styles.successOverlay} role='status' aria-live='polite'>
			<div className={styles.successCard}>
				<span className={styles.successMark} aria-hidden>
					✓
				</span>
				<p className={styles.successTitle}>Сохранено</p>
				<p className={styles.successText}>Условия оплаты обновлены</p>
			</div>
		</div>
	) : null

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
					<div className={styles.formRow}>
						<Input
							label='Изменить сумму оплаты'
							type='text'
							inputMode='numeric'
							value={amount}
							onChange={event => setAmount(event.target.value)}
							disabled={isPending}
						/>

						<div className={styles.dayField}>
							<span className={styles.dayLabel}>Изменить дату оплаты</span>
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
						</div>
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
				<Button
					variant='secondary'
					onClick={() => {
						resetForm()
						setIsEditing(true)
					}}
				>
					Изменить
				</Button>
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
					</div>

					<ul className={styles.timeline}>
						<PaymentRow
							dateLabel={formatDisplayDate(payment.nextPlannedDate)}
							amount={formatMoney(payment.amount)}
							sideLabel='День'
							sideValue={`${payment.paymentDay}-е число`}
							tone={statusTone(payment.status)}
						/>
					</ul>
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
								/>
							))}
						</ul>
					)}
				</div>
			)}
		</section>
	)
}
