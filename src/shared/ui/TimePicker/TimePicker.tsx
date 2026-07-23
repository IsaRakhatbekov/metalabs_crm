'use client'

import { useId } from 'react'
import styles from './TimePicker.module.scss'

type TimePickerProps = {
	label?: string
	error?: string
	hint?: string
	value?: string
	name?: string
	disabled?: boolean
	minuteStep?: number
	onChange?: (value: string) => void
}

function buildHours() {
	return Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))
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
	onChange,
}: TimePickerProps) {
	const pickerId = useId()
	const hours = buildHours()
	const minutes = buildMinutes(minuteStep)
	const parsed = parseTime(value)

	const selectHour = (hour: string) => {
		if (disabled) return
		const minute = parsed?.minute ?? '00'
		onChange?.(`${hour}:${minute}`)
	}

	const selectMinute = (minute: string) => {
		if (disabled) return
		const hour = parsed?.hour ?? '18'
		onChange?.(`${hour}:${minute}`)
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
						{hours.map(hour => (
							<button
								key={hour}
								type='button'
								disabled={disabled}
								className={[
									styles.option,
									parsed?.hour === hour ? styles.optionSelected : '',
								]
									.filter(Boolean)
									.join(' ')}
								aria-pressed={parsed?.hour === hour}
								onClick={() => selectHour(hour)}
							>
								{hour}
							</button>
						))}
					</div>
				</div>

				<div className={styles.block}>
					<span className={styles.blockTitle}>Минуты</span>
					<div className={styles.minutesGrid}>
						{minutes.map(minute => (
							<button
								key={minute}
								type='button'
								disabled={disabled}
								className={[
									styles.option,
									parsed?.minute === minute ? styles.optionSelected : '',
								]
									.filter(Boolean)
									.join(' ')}
								aria-pressed={parsed?.minute === minute}
								onClick={() => selectMinute(minute)}
							>
								{minute}
							</button>
						))}
					</div>
				</div>
			</div>

			{error ? <span className={styles.error}>{error}</span> : null}
			{!error && hint ? <span className={styles.hint}>{hint}</span> : null}
		</div>
	)
}
