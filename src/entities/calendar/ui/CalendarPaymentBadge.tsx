'use client'

/** Бейдж оплаты: краткая карточка у курсора при наведении. */

import Link from 'next/link'
import { useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import type { CalendarPaymentItem } from '../model/types'
import styles from './CalendarMonth.module.scss'

const STATUS_LABEL: Record<CalendarPaymentItem['status'], string> = {
	paid: 'Оплатил',
	due: 'Ожидается',
	overdue: 'Должен',
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

type CalendarPaymentBadgeProps = {
	payment: CalendarPaymentItem
	studentHref?: string
}

type PopoverPoint = {
	x: number
	y: number
}

export function CalendarPaymentBadge({
	payment,
	studentHref,
}: CalendarPaymentBadgeProps) {
	const [point, setPoint] = useState<PopoverPoint | null>(null)

	const showAt = (event: MouseEvent<HTMLElement>) => {
		setPoint({ x: event.clientX, y: event.clientY })
	}

	const hide = () => {
		setPoint(null)
	}

	const label = `Оплата · ${payment.studentName}`

	const badge = studentHref ? (
		<Link
			href={studentHref}
			className={styles.paymentBadge}
			title={payment.studentName}
			onMouseEnter={showAt}
			onMouseMove={showAt}
			onMouseLeave={hide}
		>
			{label}
		</Link>
	) : (
		<div
			className={styles.paymentBadge}
			title={payment.studentName}
			onMouseEnter={showAt}
			onMouseMove={showAt}
			onMouseLeave={hide}
		>
			{label}
		</div>
	)

	return (
		<>
			{badge}

			{point && typeof document !== 'undefined'
				? createPortal(
						<div
							className={styles.paymentCursorPopover}
							role='tooltip'
							style={{
								top: point.y + 14,
								left: point.x + 14,
							}}
						>
							<p className={styles.paymentPopoverName}>{payment.studentName}</p>
							<dl className={styles.paymentPopoverList}>
								<div>
									<dt>Группа</dt>
									<dd>{payment.groupName}</dd>
								</div>
								<div>
									<dt>Сумма</dt>
									<dd>{formatMoney(payment.amount)}</dd>
								</div>
								<div>
									<dt>Дата</dt>
									<dd>{formatRuDate(payment.plannedDate)}</dd>
								</div>
								<div>
									<dt>Статус</dt>
									<dd>{STATUS_LABEL[payment.status]}</dd>
								</div>
							</dl>
						</div>,
						document.body,
					)
				: null}
		</>
	)
}
