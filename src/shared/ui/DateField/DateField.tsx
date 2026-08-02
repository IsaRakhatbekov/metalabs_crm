'use client'

/** Компактный выбор даты: кнопка dd.mm.yyyy, календарь — поповер в портале (не обрезается родителем). */

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatDisplayDate } from '@/shared/ui/DatePicker/calendar'
import { DatePicker } from '@/shared/ui/DatePicker'
import { CalendarIcon } from '@/shared/ui/icons'
import styles from './DateField.module.scss'

type DateFieldProps = {
	label?: string
	error?: string
	hint?: string
	value?: string
	name?: string
	placeholder?: string
	disabled?: boolean
	onChange?: (value: string) => void
}

const POPOVER_WIDTH = 340
const POPOVER_MARGIN = 8

export function DateField({
	label,
	error,
	hint,
	value = '',
	name,
	placeholder = 'Выбрать дату',
	disabled,
	onChange,
}: DateFieldProps) {
	const fieldId = useId()
	const rootRef = useRef<HTMLDivElement>(null)
	const triggerRef = useRef<HTMLButtonElement>(null)
	const popoverRef = useRef<HTMLDivElement>(null)
	const [isOpen, setIsOpen] = useState(false)
	const [position, setPosition] = useState<{
		top: number
		left: number
	} | null>(null)

	const updatePosition = () => {
		const trigger = triggerRef.current
		if (!trigger) return

		const rect = trigger.getBoundingClientRect()
		const viewportWidth = window.innerWidth
		const viewportHeight = window.innerHeight
		const popoverHeight = popoverRef.current?.offsetHeight ?? 380

		let left = rect.left
		if (left + POPOVER_WIDTH + POPOVER_MARGIN > viewportWidth) {
			left = Math.max(POPOVER_MARGIN, viewportWidth - POPOVER_WIDTH - POPOVER_MARGIN)
		}

		const spaceBelow = viewportHeight - rect.bottom
		const openUpward =
			spaceBelow < popoverHeight + POPOVER_MARGIN && rect.top > popoverHeight

		const top = openUpward
			? Math.max(POPOVER_MARGIN, rect.top - popoverHeight - 6)
			: rect.bottom + 6

		setPosition({ top, left })
	}

	useLayoutEffect(() => {
		if (!isOpen) return
		updatePosition()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isOpen])

	useEffect(() => {
		if (!isOpen) return

		const onPointerDown = (event: MouseEvent) => {
			const target = event.target as Node
			if (
				!rootRef.current?.contains(target) &&
				!popoverRef.current?.contains(target)
			) {
				setIsOpen(false)
			}
		}

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') setIsOpen(false)
		}

		const onViewportChange = () => setIsOpen(false)

		document.addEventListener('mousedown', onPointerDown)
		document.addEventListener('keydown', onKeyDown)
		window.addEventListener('resize', onViewportChange)
		window.addEventListener('scroll', onViewportChange, true)
		return () => {
			document.removeEventListener('mousedown', onPointerDown)
			document.removeEventListener('keydown', onKeyDown)
			window.removeEventListener('resize', onViewportChange)
			window.removeEventListener('scroll', onViewportChange, true)
		}
	}, [isOpen])

	return (
		<div className={styles.field} ref={rootRef}>
			{label ? (
				<span className={styles.label} id={`${fieldId}-label`}>
					{label}
				</span>
			) : null}

			<input type='hidden' name={name} value={value} readOnly />

			<button
				ref={triggerRef}
				type='button'
				className={[
					styles.trigger,
					isOpen ? styles.triggerOpen : '',
					error ? styles.invalid : '',
					!value ? styles.placeholder : '',
				]
					.filter(Boolean)
					.join(' ')}
				disabled={disabled}
				aria-labelledby={label ? `${fieldId}-label` : undefined}
				aria-expanded={isOpen}
				aria-haspopup='dialog'
				onClick={() => {
					if (!disabled) setIsOpen(prev => !prev)
				}}
			>
				<CalendarIcon size={16} className={styles.triggerIcon} />
				<span className={styles.triggerText}>
					{value ? formatDisplayDate(value) : placeholder}
				</span>
			</button>

			{isOpen && typeof document !== 'undefined'
				? createPortal(
						<div
							ref={popoverRef}
							className={styles.popover}
							role='dialog'
							style={{
								position: 'fixed',
								top: position?.top ?? -9999,
								left: position?.left ?? -9999,
								width: POPOVER_WIDTH,
								visibility: position ? 'visible' : 'hidden',
							}}
						>
							<DatePicker
								value={value}
								onChange={next => {
									onChange?.(next)
									setIsOpen(false)
								}}
							/>
						</div>,
						document.body,
					)
				: null}

			{error ? <span className={styles.error}>{error}</span> : null}
			{!error && hint ? <span className={styles.hint}>{hint}</span> : null}
		</div>
	)
}
