'use client'

import { useId, useState } from 'react'
import {
	buildYearOptions,
	formatDisplayDate,
	getMonthCells,
	getMonthLabel,
	getMonthLabels,
	getWeekdayLabels,
	isSameDay,
	parseDateValue,
	toDateValue,
} from './calendar'
import styles from './DatePicker.module.scss'

type DatePickerProps = {
	label?: string
	error?: string
	hint?: string
	value?: string
	name?: string
	disabled?: boolean
	onChange?: (value: string) => void
}

export function DatePicker({
	label,
	error,
	hint,
	value = '',
	name,
	disabled,
	onChange,
}: DatePickerProps) {
	const pickerId = useId()
	const selected = parseDateValue(value)
	const initialView = selected ?? new Date()
	const [viewYear, setViewYear] = useState(initialView.getFullYear())
	const [viewMonth, setViewMonth] = useState(initialView.getMonth())

	const today = new Date()
	const todayWeekdayIndex = (today.getDay() + 6) % 7

	const shiftMonth = (delta: number) => {
		if (disabled) return
		const next = new Date(viewYear, viewMonth + delta, 1)
		setViewYear(next.getFullYear())
		setViewMonth(next.getMonth())
	}

	const selectDay = (day: number) => {
		if (disabled) return
		onChange?.(toDateValue(new Date(viewYear, viewMonth, day)))
	}

	const cells = getMonthCells(viewYear, viewMonth)
	const yearOptions = buildYearOptions(new Date().getFullYear())
	const isCurrentMonthView =
		viewYear === today.getFullYear() && viewMonth === today.getMonth()

	return (
		<div className={styles.field}>
			{label ? (
				<span className={styles.label} id={`${pickerId}-label`}>
					{label}
					{value ? (
						<span className={styles.selectedValue}>
							{' '}
							· {formatDisplayDate(value)}
						</span>
					) : null}
				</span>
			) : null}

			<input type='hidden' name={name} value={value} readOnly />

			<div
				className={[styles.calendar, error ? styles.invalid : '']
					.filter(Boolean)
					.join(' ')}
				role='group'
				aria-labelledby={label ? `${pickerId}-label` : undefined}
			>
				<div className={styles.toolbar}>
					<button
						type='button'
						className={styles.navButton}
						aria-label='Предыдущий месяц'
						disabled={disabled}
						onClick={() => shiftMonth(-1)}
					>
						‹
					</button>

					<div className={styles.selectors}>
						<label className={styles.selectWrap}>
							<select
								className={styles.select}
								value={viewMonth}
								disabled={disabled}
								aria-label='Месяц'
								onChange={event => setViewMonth(Number(event.target.value))}
							>
								{getMonthLabels().map((monthLabel, index) => (
									<option key={monthLabel} value={index}>
										{monthLabel}
									</option>
								))}
							</select>
							<span>{getMonthLabel(viewMonth)}</span>
						</label>

						<label className={styles.selectWrap}>
							<select
								className={styles.select}
								value={viewYear}
								disabled={disabled}
								aria-label='Год'
								onChange={event => setViewYear(Number(event.target.value))}
							>
								{yearOptions.map(year => (
									<option key={year} value={year}>
										{year}
									</option>
								))}
							</select>
							<span>{viewYear}</span>
						</label>
					</div>

					<button
						type='button'
						className={styles.navButton}
						aria-label='Следующий месяц'
						disabled={disabled}
						onClick={() => shiftMonth(1)}
					>
						›
					</button>
				</div>

				<div className={styles.weekdays}>
					{getWeekdayLabels().map((day, index) => (
						<span
							key={day}
							className={[
								styles.weekday,
								isCurrentMonthView && index === todayWeekdayIndex
									? styles.weekdayToday
									: '',
							]
								.filter(Boolean)
								.join(' ')}
						>
							{day}
						</span>
					))}
				</div>

				<div className={styles.grid}>
					{cells.map((cell, index) => {
						if (!cell) {
							return <div key={`empty-${index}`} className={styles.empty} />
						}

						const date = new Date(cell.year, cell.month, cell.day)
						const isToday = isSameDay(date, today)
						const isSelected = selected ? isSameDay(date, selected) : false

						return (
							<button
								key={`${cell.year}-${cell.month}-${cell.day}`}
								type='button'
								disabled={disabled}
								className={[
									styles.day,
									isToday ? styles.today : '',
									isSelected ? styles.selected : '',
								]
									.filter(Boolean)
									.join(' ')}
								aria-current={isToday ? 'date' : undefined}
								aria-pressed={isSelected}
								onClick={() => selectDay(cell.day)}
							>
								<span className={styles.dayNumber}>
									{String(cell.day).padStart(2, '0')}
								</span>
							</button>
						)
					})}
				</div>
			</div>

			{error ? <span className={styles.error}>{error}</span> : null}
			{!error && hint ? <span className={styles.hint}>{hint}</span> : null}
		</div>
	)
}
