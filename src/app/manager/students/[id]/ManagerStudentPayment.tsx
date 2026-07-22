'use client'

/** Блок оплаты в профиле студента у менеджера: ближайший платёж, история, фиксация. */

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import {
	addPaymentRecordAction,
	type PaymentFull,
	type PaymentMethod,
	type PaymentRecord,
	type PaymentStatus,
} from '@/entities/payment'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { Select } from '@/shared/ui/Select'
import styles from './ManagerStudentPayment.module.scss'

/** Пока нет auth — фиксируем от имени менеджера-мока. */
const MANAGER_RECORDED_BY = 'user-mgr1'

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

type ManagerStudentPaymentProps = {
	payment: PaymentFull
}

type TabId = 'upcoming' | 'history'

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatDisplayDate(value: string): string {
	const date = new Date(`${value}T12:00:00`)
	if (Number.isNaN(date.getTime())) return value

	return date.toLocaleDateString('ru-RU', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	})
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function statusTone(status: PaymentStatus): 'ok' | 'warn' | 'danger' {
	if (status === 'paid') return 'ok'
	if (status === 'overdue') return 'danger'
	return 'warn'
}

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

export function ManagerStudentPayment({ payment }: ManagerStudentPaymentProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [tab, setTab] = useState<TabId>('upcoming')
	const [isRecording, setIsRecording] = useState(false)
	const [amount, setAmount] = useState(String(payment.amount))
	const [paidAt, setPaidAt] = useState(todayValue())
	const [method, setMethod] = useState<PaymentMethod>('cash')
	const [error, setError] = useState<string | null>(null)
	const [showSuccess, setShowSuccess] = useState(false)

	useEffect(() => {
		if (!showSuccess) return
		const timer = window.setTimeout(() => setShowSuccess(false), 2800)
		return () => window.clearTimeout(timer)
	}, [showSuccess])

	const historyNewestFirst = [...payment.history].sort((a, b) =>
		b.paidAt.localeCompare(a.paidAt),
	)

	const canRecord = payment.status !== 'paid'

	const openRecord = () => {
		setAmount(String(payment.amount))
		setPaidAt(todayValue())
		setMethod('cash')
		setError(null)
		setIsRecording(true)
	}

	const closeRecord = () => {
		setIsRecording(false)
		setError(null)
	}

	const handleRecord = () => {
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
				const updated = await addPaymentRecordAction(payment.id, {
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

	return (
		<section className={styles.card}>
			{showSuccess ? (
				<div className={styles.successOverlay} role='status' aria-live='polite'>
					<div className={styles.successCard}>
						<span className={styles.successMark} aria-hidden>
							✓
						</span>
						<p className={styles.successTitle}>Сохранено</p>
						<p className={styles.successText}>Оплата зафиксирована</p>
					</div>
				</div>
			) : null}

			<header className={styles.head}>
				<h2 className={styles.title}>Оплата</h2>
				{canRecord ? (
					<Button onClick={openRecord}>Зафиксировать</Button>
				) : null}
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

			<Modal
				open={isRecording}
				onClose={closeRecord}
				title='Зафиксировать оплату'
			>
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
						<Button type='submit' disabled={isPending}>
							{isPending ? 'Сохранение…' : 'Зафиксировать'}
						</Button>
					</div>
				</form>
			</Modal>
		</section>
	)
}
