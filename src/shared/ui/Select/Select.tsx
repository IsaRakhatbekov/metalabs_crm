'use client'

import { useEffect, useId, useRef, useState } from 'react'
import styles from './Select.module.scss'

export type SelectOption = {
	value: string
	label: string
	disabled?: boolean
}

type SelectProps = {
	label?: string
	error?: string
	hint?: string
	options: SelectOption[]
	value?: string
	name?: string
	placeholder?: string
	disabled?: boolean
	onChange?: (value: string) => void
}

export function Select({
	label,
	error,
	hint,
	options,
	value = '',
	name,
	placeholder = 'Выберите…',
	disabled,
	onChange,
}: SelectProps) {
	const selectId = useId()
	const rootRef = useRef<HTMLDivElement>(null)
	const [isOpen, setIsOpen] = useState(false)

	const selectedOption = options.find(option => option.value === value)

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

	const selectOption = (option: SelectOption) => {
		if (option.disabled) return
		onChange?.(option.value)
		setIsOpen(false)
	}

	return (
		<div className={styles.field} ref={rootRef}>
			{label ? (
				<span className={styles.label} id={`${selectId}-label`}>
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
					!selectedOption ? styles.placeholder : '',
				]
					.filter(Boolean)
					.join(' ')}
				disabled={disabled}
				aria-labelledby={label ? `${selectId}-label` : undefined}
				aria-expanded={isOpen}
				aria-haspopup='listbox'
				onClick={() => {
					if (!disabled) setIsOpen(prev => !prev)
				}}
			>
				<span className={styles.triggerText}>
					{selectedOption?.label ?? placeholder}
				</span>
				<span className={styles.chevron} aria-hidden>
					▾
				</span>
			</button>

			{isOpen ? (
				<ul
					className={styles.dropdown}
					role='listbox'
					aria-labelledby={label ? `${selectId}-label` : undefined}
				>
					{options.map(option => {
						const isSelected = option.value === value

						return (
							<li key={option.value} role='presentation'>
								<button
									type='button'
									role='option'
									disabled={option.disabled}
									aria-selected={isSelected}
									className={[
										styles.option,
										isSelected ? styles.optionSelected : '',
									]
										.filter(Boolean)
										.join(' ')}
									onClick={() => selectOption(option)}
								>
									{option.label}
								</button>
							</li>
						)
					})}
				</ul>
			) : null}

			{error ? <span className={styles.error}>{error}</span> : null}
			{!error && hint ? <span className={styles.hint}>{hint}</span> : null}
		</div>
	)
}
