import styles from './Checkbox.module.scss'

type CheckboxProps = {
	checked: boolean
	label: string
	/** Цвет иконки в состоянии checked */
	color?: string
	onCheckedChange: (checked: boolean) => void
	className?: string
} & Omit<
	React.ButtonHTMLAttributes<HTMLButtonElement>,
	'onChange' | 'type' | 'children'
>

function CheckedIcon({ color }: { color: string }) {
	return (
		<svg
			className={styles.icon}
			viewBox='0 0 24 24'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
		>
			<rect x='1' y='1' width='22' height='22' rx='7' fill={color} />
			<path
				d='M6.5 12.5 10 16l7.5-8'
				fill='none'
				stroke='#fff'
				strokeWidth='2.4'
				strokeLinecap='round'
				strokeLinejoin='round'
			/>
		</svg>
	)
}

export function Checkbox({
	checked,
	label,
	color = 'var(--color-primary)',
	onCheckedChange,
	className,
	...props
}: CheckboxProps) {
	return (
		<button
			type='button'
			role='checkbox'
			aria-checked={checked}
			aria-label={label}
			className={[styles.item, checked ? styles.itemOn : '', className]
				.filter(Boolean)
				.join(' ')}
			onClick={() => onCheckedChange(!checked)}
			{...props}
		>
			{checked ? (
				<CheckedIcon color={color} />
			) : (
				<span className={styles.boxEmpty} aria-hidden />
			)}
			<span className={styles.label}>{label}</span>
		</button>
	)
}
