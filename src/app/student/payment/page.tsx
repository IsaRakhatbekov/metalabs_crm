/**
 * Оплата студента: статус, сумма, ближайшая дата, мини-календарь и история (§3.9).
 */

import {
	getPaymentByStudentId,
	resolveEffectivePaymentAmount,
	type PaymentMethod,
	type PaymentStatus,
} from '@/entities/payment'
import { getGroupById } from '@/entities/group'
import { getStudentById } from '@/entities/student'
import { getCurrentUser } from '@/features/auth'
import styles from './page.module.scss'

const STATUS_LABEL: Record<PaymentStatus, string> = {
	paid: 'Оплачено',
	due: 'Должен',
	overdue: 'Просрочено',
}

const STATUS_CLASS: Record<PaymentStatus, string> = {
	paid: styles.statusPaid,
	due: styles.statusDue,
	overdue: styles.statusOverdue,
}

const METHOD_LABEL: Record<PaymentMethod, string> = {
	cash: 'Наличные',
	online: 'Онлайн',
}

function todayValue(): string {
	const now = new Date()
	const y = now.getFullYear()
	const m = String(now.getMonth() + 1).padStart(2, '0')
	const d = String(now.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function formatNextPayment(value: string): { day: string; rest: string } {
	const date = new Date(`${value}T12:00:00`)
	if (Number.isNaN(date.getTime())) {
		return { day: value, rest: '' }
	}

	const full = date
		.toLocaleDateString('ru-RU', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
		})
		.replace(/\s*г\.?$/, '')
	const day = String(date.getDate())
	const rest = full.replace(new RegExp(`^${day}\\s*`), '')

	return { day, rest }
}

function buildMonthGrid(anchor: string) {
	const [yearStr, monthStr] = anchor.split('-')
	const year = Number(yearStr)
	const month = Number(monthStr)
	const first = new Date(year, month - 1, 1)
	const daysInMonth = new Date(year, month, 0).getDate()
	const startWeekday = (first.getDay() + 6) % 7
	const cells: Array<{ date: string | null; day: number | null }> = []

	for (let i = 0; i < startWeekday; i += 1) {
		cells.push({ date: null, day: null })
	}

	for (let day = 1; day <= daysInMonth; day += 1) {
		const date = `${yearStr}-${monthStr}-${String(day).padStart(2, '0')}`
		cells.push({ date, day })
	}

	while (cells.length % 7 !== 0) {
		cells.push({ date: null, day: null })
	}

	return {
		label: first.toLocaleDateString('ru-RU', {
			month: 'long',
			year: 'numeric',
		}),
		cells,
	}
}

export default async function StudentPaymentPage() {
	const user = await getCurrentUser()
	const student = user?.profileId ? await getStudentById(user.profileId) : null

	if (!student) {
		return (
			<div className={styles.page}>
				<p className={styles.empty}>Студент не найден</p>
			</div>
		)
	}

	const payment = await getPaymentByStudentId(student.id)

	if (!payment) {
		return (
			<div className={styles.page}>
				<header className={styles.header}>
					<p className={styles.eyebrow}>Личный кабинет</p>
					<h1 className={styles.title}>Оплата</h1>
				</header>
				<p className={styles.empty}>Данных об оплате пока нет</p>
			</div>
		)
	}

	const today = todayValue()
	const group = await getGroupById(student.groupId)
	const effectiveAmount = resolveEffectivePaymentAmount(
		payment,
		group?.price ?? null,
		payment.nextPlannedDate,
	).amount
	const history = [...payment.history].sort((a, b) =>
		b.paidAt.localeCompare(a.paidAt),
	)
	const month = buildMonthGrid(today)
	const nextPayment = formatNextPayment(payment.nextPlannedDate)

	return (
		<div className={styles.page}>
			<header className={styles.header}>
				<p className={styles.eyebrow}>Личный кабинет</p>
				<h1 className={styles.title}>Оплата</h1>
				<p className={styles.subtitle}>
					Статус, ближайшая дата и история ваших платежей
				</p>
			</header>

			<div className={styles.topLayout}>
				<section className={styles.summary} aria-label='Сводка по оплате'>
					<article
						className={[styles.card, STATUS_CLASS[payment.status]].join(' ')}
					>
						<div className={styles.cardTop}>
							<p className={styles.cardTitle}>Статус</p>
							<p className={styles.cardHint}>
								День оплаты · {payment.paymentDay}-е число
							</p>
						</div>
						<p className={styles.cardValue}>{STATUS_LABEL[payment.status]}</p>
					</article>

					<article className={styles.card}>
						<div className={styles.cardTop}>
							<p className={styles.cardTitle}>Сумма</p>
							<p className={styles.cardHint}>В месяц</p>
						</div>
						<p className={styles.cardValue}>
							<span className={styles.cardAmount}>
								{effectiveAmount.toLocaleString('ru-RU')}
							</span>
							<span className={styles.cardCurrency}>сом</span>
						</p>
					</article>

					<article className={styles.card}>
						<div className={styles.cardTop}>
							<p className={styles.cardTitle}>Ближайшая</p>
							<p className={styles.cardHint}>Следующий плановый платёж</p>
						</div>
						<p className={styles.cardValue}>
							<span className={styles.cardDay}>{nextPayment.day}</span>{' '}
							<span className={styles.cardDateRest}>{nextPayment.rest}</span>
						</p>
					</article>
				</section>

				<article className={styles.calendarCard}>
					<div className={styles.calendarHead}>
						<h2 className={styles.calendarTitle}>Календарь</h2>
						<p className={styles.calendarMonth}>{month.label}</p>
					</div>
					<div className={styles.weekdayRow}>
						{['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => (
							<span key={day}>{day}</span>
						))}
					</div>
					<div className={styles.monthGrid}>
						{month.cells.map((cell, index) => {
							if (!cell.date || cell.day === null) {
								return (
									<span key={`empty-${index}`} className={styles.dayEmpty} />
								)
							}

							const isToday = cell.date === today

							return (
								<span
									key={cell.date}
									className={[
										styles.dayCell,
										isToday ? styles.dayToday : '',
									]
										.filter(Boolean)
										.join(' ')}
								>
									{cell.day}
								</span>
							)
						})}
					</div>
				</article>
			</div>

			<section className={styles.historyCard} aria-label='История платежей'>
				<div className={styles.historyHead}>
					<h2 className={styles.historyTitle}>История</h2>
					<p className={styles.historyHint}>Фактически внесённые платежи</p>
				</div>

				{history.length === 0 ? (
					<p className={styles.historyEmpty}>Пока нет записей об оплате</p>
				) : (
					<ul className={styles.historyList}>
						{history.map(record => (
							<li key={record.id} className={styles.historyItem}>
								<div className={styles.historyMain}>
									<p className={styles.historyAmount}>
										{formatMoney(record.amount)}
									</p>
									<p className={styles.historyMeta}>
										{formatRuDate(record.paidAt)}
										{record.note ? ` · ${record.note}` : ''}
									</p>
								</div>
								<div className={styles.historySide}>
									<span className={styles.historyMethod}>
										{METHOD_LABEL[record.method]}
									</span>
									{record.receiptUrl ? (
										<a
											href={record.receiptUrl}
											target='_blank'
											rel='noreferrer'
											className={styles.historyReceipt}
										>
											Чек
										</a>
									) : null}
								</div>
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	)
}
