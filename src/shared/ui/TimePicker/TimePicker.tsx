'use client'

import {
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
	type MouseEvent,
} from 'react'
import { createPortal } from 'react-dom'
import styles from './TimePicker.module.scss'

export type TimePickerBlockedInfo = {
	items: TimePickerBlockedItem[]
}

export type TimePickerBlockedItem = {
	title: string
	groupName: string
	busyTime: string
	classroomName?: string
	days: string
}

type TimePickerProps = {
	label?: string
	error?: string
	hint?: string
	value?: string
	name?: string
	disabled?: boolean
	minuteStep?: number
	/** Первый час в сетке (включительно), 0–23. По умолчанию 0. */
	minHour?: number
	/** Последний час в сетке (включительно), 0–23. По умолчанию 23. */
	maxHour?: number
	/** Крупный бейдж интервала урока (например «18:00–19:30»). */
	rangeLabel?: string
	/** Старт «HH:MM» занят (урок 1.5 ч пересекается с конфликтом). */
	isStartBlocked?: (start: string) => boolean
	/** Группа и интервал для поповера на занятой ячейке. */
	blockedInfo?: (start: string) => TimePickerBlockedInfo | undefined
	onChange?: (value: string) => void
}

type PopoverState = {
	x: number
	y: number
	start: string
}

type PopoverCoords = {
	top: number
	left: number
}

const POPOVER_GAP = 14
const POPOVER_PAD = 12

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

function buildHours(minHour: number, maxHour: number) {
	const from = Math.max(0, Math.min(23, minHour))
	const to = Math.max(from, Math.min(23, maxHour))
	const hours: string[] = []
	for (let hour = from; hour <= to; hour += 1) {
		hours.push(String(hour).padStart(2, '0'))
	}
	return hours
}

function buildMinutes(step: number) {
	const minutes: string[] = []
	for (let minute = 0; minute < 60; minute += step) {
		minutes.push(String(minute).padStart(2, '0'))
	}
	return minutes
}

function parseTime(value: string): { hour: string; minute: string } | null {
	if (!value) return null
	const [hour, minute] = value.split(':')
	if (!hour || !minute) return null
	return { hour, minute }
}

export function TimePicker({
	label = 'Выберите время',
	error,
	hint,
	value = '',
	name,
	disabled,
	minuteStep = 15,
	minHour = 0,
	maxHour = 23,
	rangeLabel,
	isStartBlocked,
	blockedInfo,
	onChange,
}: TimePickerProps) {
	const pickerId = useId()
	const hours = buildHours(minHour, maxHour)
	const minutes = buildMinutes(minuteStep)
	const parsed = parseTime(value)
	const defaultHour = hours.includes('18')
		? '18'
		: (hours[0] ?? '09')
	const [popover, setPopover] = useState<PopoverState | null>(null)
	const [coords, setCoords] = useState<PopoverCoords | null>(null)
	const popoverRef = useRef<HTMLDivElement>(null)

	const isBlocked = (start: string) => Boolean(isStartBlocked?.(start))

	const isHourFullyBlocked = (hour: string) =>
		minutes.every(minute => isBlocked(`${hour}:${minute}`))

	const firstFreeMinute = (hour: string, preferred?: string) => {
		if (preferred && !isBlocked(`${hour}:${preferred}`)) return preferred
		return minutes.find(minute => !isBlocked(`${hour}:${minute}`)) ?? null
	}

	const resolveHourStart = (hour: string) => {
		const preferred = `${hour}:${parsed?.minute ?? '00'}`
		if (isBlocked(preferred)) return preferred
		const blockedMinute = minutes.find(minute =>
			isBlocked(`${hour}:${minute}`),
		)
		return blockedMinute ? `${hour}:${blockedMinute}` : `${hour}:00`
	}

	const livePopoverInfo = popover
		? blockedInfo?.(popover.start)
		: undefined

	useEffect(() => {
		if (!popover) return
		if (!isBlocked(popover.start) || !blockedInfo?.(popover.start)) {
			setPopover(null)
			setCoords(null)
		}
	}, [popover, isStartBlocked, blockedInfo])

	useLayoutEffect(() => {
		if (!popover || !livePopoverInfo || !popoverRef.current) {
			setCoords(null)
			return
		}

		const rect = popoverRef.current.getBoundingClientRect()
		const next = placePopover(
			popover.x,
			popover.y,
			rect.width,
			rect.height,
		)
		setCoords(prev =>
			prev && prev.top === next.top && prev.left === next.left
				? prev
				: next,
		)
	}, [
		popover?.x,
		popover?.y,
		popover?.start,
		livePopoverInfo?.items.length,
	])

	const showBusyPopover = (
		event: MouseEvent<HTMLElement>,
		start: string | undefined,
	) => {
		if (!start || !isBlocked(start)) {
			setPopover(null)
			setCoords(null)
			return
		}
		setPopover({ x: event.clientX, y: event.clientY, start })
	}

	const hideBusyPopover = () => {
		setPopover(null)
		setCoords(null)
	}

	const selectHour = (hour: string) => {
		if (disabled || isHourFullyBlocked(hour)) return
		const preferred = parsed?.minute ?? '00'
		const freeMinute = firstFreeMinute(hour, preferred)
		if (freeMinute) onChange?.(`${hour}:${freeMinute}`)
	}

	const selectMinute = (minute: string) => {
		if (disabled) return
		const hour =
			parsed?.hour && hours.includes(parsed.hour)
				? parsed.hour
				: defaultHour
		const start = `${hour}:${minute}`
		if (isBlocked(start)) return
		onChange?.(start)
	}

	return (
		<div className={styles.field}>
			{label ? (
				<span className={styles.label} id={`${pickerId}-label`}>
					{label}
					{value ? (
						<span className={styles.selectedValue}> · {value}</span>
					) : null}
				</span>
			) : null}

			<input type='hidden' name={name} value={value} readOnly />

			<div
				className={[styles.picker, error ? styles.invalid : '']
					.filter(Boolean)
					.join(' ')}
				role='group'
				aria-labelledby={label ? `${pickerId}-label` : undefined}
			>
				<div className={styles.block}>
					<span className={styles.blockTitle}>Часы</span>
					<div className={styles.hoursGrid}>
						{hours.map(hour => {
							const hourBusy = isHourFullyBlocked(hour)
							const hourStart = hourBusy
								? resolveHourStart(hour)
								: undefined
							return (
								<button
									key={hour}
									type='button'
									disabled={disabled}
									aria-disabled={disabled || hourBusy}
									className={[
										styles.option,
										parsed?.hour === hour ? styles.optionSelected : '',
										hourBusy ? styles.optionBusy : '',
									]
										.filter(Boolean)
										.join(' ')}
									aria-pressed={parsed?.hour === hour}
									onClick={() => selectHour(hour)}
									onMouseEnter={event =>
										showBusyPopover(event, hourStart)
									}
									onMouseMove={event =>
										showBusyPopover(event, hourStart)
									}
									onMouseLeave={hideBusyPopover}
								>
									{hour}
								</button>
							)
						})}
					</div>
				</div>

				<div className={styles.block}>
					<span className={styles.blockTitle}>Минуты</span>
					<div className={styles.minutesGrid}>
						{minutes.map(minute => {
							const hour = parsed?.hour
							const start = hour ? `${hour}:${minute}` : null
							const minuteBusy = start ? isBlocked(start) : false
							return (
								<button
									key={minute}
									type='button'
									disabled={disabled}
									aria-disabled={disabled || minuteBusy}
									className={[
										styles.option,
										parsed?.minute === minute
											? styles.optionSelected
											: '',
										minuteBusy ? styles.optionBusy : '',
									]
										.filter(Boolean)
										.join(' ')}
									aria-pressed={parsed?.minute === minute}
									onClick={() => selectMinute(minute)}
									onMouseEnter={event =>
										showBusyPopover(
											event,
											minuteBusy && start ? start : undefined,
										)
									}
									onMouseMove={event =>
										showBusyPopover(
											event,
											minuteBusy && start ? start : undefined,
										)
									}
									onMouseLeave={hideBusyPopover}
								>
									{minute}
								</button>
							)
						})}
					</div>
				</div>
			</div>

			{error ? <span className={styles.error}>{error}</span> : null}
			{!error && hint ? <span className={styles.hint}>{hint}</span> : null}
			{rangeLabel ? (
				<p className={styles.rangeBadge} role='status'>
					<span className={styles.rangeBadgeLabel}>Урок</span>
					<span className={styles.rangeBadgeValue}>{rangeLabel}</span>
					<span className={styles.rangeBadgeMeta}>1.5 часа</span>
				</p>
			) : null}

			{popover && livePopoverInfo && typeof document !== 'undefined'
				? createPortal(
						<div
							ref={popoverRef}
							className={styles.cursorPopover}
							role='tooltip'
							style={{
								top: coords?.top ?? popover.y + POPOVER_GAP,
								left: coords?.left ?? popover.x + POPOVER_GAP,
								visibility: coords ? 'visible' : 'hidden',
							}}
						>
							{livePopoverInfo.items.map((item, index) => (
								<div
									key={`${item.title}-${item.groupName}-${index}`}
									className={styles.cursorPopoverItem}
								>
									<p className={styles.cursorPopoverTitle}>{item.title}</p>
									<dl className={styles.cursorPopoverList}>
										<div>
											<dt>Группа</dt>
											<dd>{item.groupName}</dd>
										</div>
										<div>
											<dt>Время</dt>
											<dd>{item.busyTime}</dd>
										</div>
										{item.classroomName ? (
											<div>
												<dt>Аудитория</dt>
												<dd>{item.classroomName}</dd>
											</div>
										) : null}
										<div>
											<dt>Дни</dt>
											<dd>{item.days}</dd>
										</div>
									</dl>
								</div>
							))}
						</div>,
						document.body,
					)
				: null}
		</div>
	)
}
