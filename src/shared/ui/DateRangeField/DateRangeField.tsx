'use client'

/** Диапазон дат «от — до»: два DateField рядом, общий лейбл. */

import { DateField } from '@/shared/ui/DateField'
import styles from './DateRangeField.module.scss'

type DateRangeFieldProps = {
	label?: string
	fromValue: string
	toValue: string
	onChangeFrom: (value: string) => void
	onChangeTo: (value: string) => void
	disabled?: boolean
}

export function DateRangeField({
	label,
	fromValue,
	toValue,
	onChangeFrom,
	onChangeTo,
	disabled,
}: DateRangeFieldProps) {
	return (
		<div className={styles.field}>
			{label ? <span className={styles.label}>{label}</span> : null}
			<div className={styles.row}>
				<DateField
					placeholder='От'
					value={fromValue}
					onChange={onChangeFrom}
					disabled={disabled}
				/>
				<span className={styles.dash} aria-hidden>
					—
				</span>
				<DateField
					placeholder='До'
					value={toValue}
					onChange={onChangeTo}
					disabled={disabled}
				/>
			</div>
		</div>
	)
}
