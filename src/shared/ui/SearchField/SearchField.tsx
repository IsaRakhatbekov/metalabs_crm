import styles from './SearchField.module.scss'

type SearchFieldProps = {
	value: string
	onChange: (value: string) => void
	placeholder?: string
	'aria-label'?: string
	className?: string
	disabled?: boolean
}

export function SearchField({
	value,
	onChange,
	placeholder = 'Поиск…',
	'aria-label': ariaLabel = 'Поиск',
	className,
	disabled,
}: SearchFieldProps) {
	return (
		<label
			className={[styles.root, className].filter(Boolean).join(' ')}
		>
			<span className={styles.icon} aria-hidden>
				<svg viewBox='0 0 20 20' fill='none'>
					<circle
						cx='8.5'
						cy='8.5'
						r='5.5'
						stroke='currentColor'
						strokeWidth='1.8'
					/>
					<path
						d='M12.5 12.5 17 17'
						stroke='currentColor'
						strokeWidth='1.8'
						strokeLinecap='round'
					/>
				</svg>
			</span>
			<input
				className={styles.input}
				type='search'
				value={value}
				onChange={event => onChange(event.target.value)}
				placeholder={placeholder}
				aria-label={ariaLabel}
				disabled={disabled}
			/>
		</label>
	)
}
