'use client'

/** Бейдж оплаты: краткая карточка у курсора при наведении. */

import Link from 'next/link'
import {
	useLayoutEffect,
	useRef,
	useState,
	type MouseEvent,
} from 'react'
import { createPortal } from 'react-dom'
import type { CalendarPaymentItem } from '../model/types'
import styles from './CalendarMonth.module.scss'

const STATUS_LABEL: Record<CalendarPaymentItem['status'], string> = {
	paid: 'Оплатил',
	due: 'Ожидается',
	overdue: 'Должен',
}

const POPOVER_GAP = 14
const POPOVER_PAD = 12

type CalendarPaymentBadgeProps = {
	payment: CalendarPaymentItem
	studentHref?: string
}

type PopoverPoint = {
	x: number
	y: number
}

type PopoverCoords = {
	top: number
	left: number
}

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function formatMoney(amount: number): string {
	return `${amount.toLocaleString('ru-RU')} сом`
}

function placePopover(
	cursorX: number,
	cursorY: number,
	width: number,
	height: number,
): PopoverCoords {
	const viewW = window.innerWidth
	const viewH = window.innerHeight

	let left = cursorX + POPOVER_GAP
	if (left + width > viewW - POPOVER_PAD) {
		left = cursorX - width - POPOVER_GAP
	}
	if (left < POPOVER_PAD) {
		left = Math.max(POPOVER_PAD, viewW - POPOVER_PAD - width)
	}

	let top = cursorY + POPOVER_GAP
	if (top + height > viewH - POPOVER_PAD) {
		top = cursorY - height - POPOVER_GAP
	}
	if (top < POPOVER_PAD) {
		top = POPOVER_PAD
	}
	if (top + height > viewH - POPOVER_PAD) {
		top = Math.max(POPOVER_PAD, viewH - POPOVER_PAD - height)
	}

	return { top, left }
}

export function CalendarPaymentBadge({
	payment,
	studentHref,
}: CalendarPaymentBadgeProps) {
	const [point, setPoint] = useState<PopoverPoint | null>(null)
	const [coords, setCoords] = useState<PopoverCoords | null>(null)
	const popoverRef = useRef<HTMLDivElement>(null)

	useLayoutEffect(() => {
		if (!point || !popoverRef.current) {
			setCoords(null)
			return
		}

		const rect = popoverRef.current.getBoundingClientRect()
		const next = placePopover(point.x, point.y, rect.width, rect.height)
		setCoords(prev =>
			prev && prev.top === next.top && prev.left === next.left
				? prev
				: next,
		)
	}, [point?.x, point?.y])

	const showAt = (event: MouseEvent<HTMLElement>) => {
		setPoint({ x: event.clientX, y: event.clientY })
	}

	const hide = () => {
		setPoint(null)
		setCoords(null)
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
							ref={popoverRef}
							className={styles.paymentCursorPopover}
							role='tooltip'
							style={{
								top: coords?.top ?? point.y + POPOVER_GAP,
								left: coords?.left ?? point.x + POPOVER_GAP,
								visibility: coords ? 'visible' : 'hidden',
							}}
						>
							<p className={styles.paymentPopoverName}>
								{payment.studentName}
							</p>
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
