'use client'

/** Компактный выбор даты: кнопка dd.mm.yyyy, календарь — поповер поверх страницы (не модалка). */

import { useEffect, useId, useRef, useState } from 'react'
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
	const [isOpen, setIsOpen] = useState(false)

	useEffect(() => {
		if (!isOpen) return

		const onPointerDown = (event: MouseEvent) => {
			if (!rootRef.current?.contains(event.target as Node)) {
				setIsOpen(false)
			}
		}

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') setIsOpen(false)
		}

		document.addEventListener('mousedown', onPointerDown)
		document.addEventListener('keydown', onKeyDown)
		return () => {
			document.removeEventListener('mousedown', onPointerDown)
			document.removeEventListener('keydown', onKeyDown)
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

			{isOpen ? (
				<div className={styles.popover} role='dialog'>
					<DatePicker
						value={value}
						onChange={next => {
							onChange?.(next)
							setIsOpen(false)
						}}
					/>
				</div>
			) : null}

			{error ? <span className={styles.error}>{error}</span> : null}
			{!error && hint ? <span className={styles.hint}>{hint}</span> : null}
		</div>
	)
}
