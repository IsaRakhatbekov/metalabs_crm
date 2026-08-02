'use client'

/** Бейдж аванса сотрудника: краткая карточка у курсора при наведении. */

import Link from 'next/link'
import {
	useLayoutEffect,
	useRef,
	useState,
	type MouseEvent,
} from 'react'
import { createPortal } from 'react-dom'
import type { CalendarAdvanceItem } from '../model/types'
import styles from './CalendarMonth.module.scss'

const POPOVER_GAP = 14
const POPOVER_PAD = 12

type CalendarAdvanceBadgeProps = {
	advance: CalendarAdvanceItem
	employeeHref?: string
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

export function CalendarAdvanceBadge({
	advance,
	employeeHref,
}: CalendarAdvanceBadgeProps) {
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

	const label = `Аванс · ${advance.employeeName}`

	const badge = employeeHref ? (
		<Link
			href={employeeHref}
			className={styles.advanceBadge}
			title={advance.employeeName}
			onMouseEnter={showAt}
			onMouseMove={showAt}
			onMouseLeave={hide}
		>
			{label}
		</Link>
	) : (
		<div
			className={styles.advanceBadge}
			title={advance.employeeName}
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
								{advance.employeeName}
							</p>
							<dl className={styles.paymentPopoverList}>
								<div>
									<dt>Сумма</dt>
									<dd>{formatMoney(advance.amount)}</dd>
								</div>
								<div>
									<dt>Дата</dt>
									<dd>{formatRuDate(advance.issuedAt)}</dd>
								</div>
								{advance.note ? (
									<div>
										<dt>Заметка</dt>
										<dd>{advance.note}</dd>
									</div>
								) : null}
							</dl>
						</div>,
						document.body,
					)
				: null}
		</>
	)
}
