import styles from './Checkbox.module.scss'

type CheckboxProps = {
	checked: boolean
	label: string
	/** Цвет заливки в состоянии checked */
	color?: string
	onCheckedChange: (checked: boolean) => void
	className?: string
} & Omit<
	React.ButtonHTMLAttributes<HTMLButtonElement>,
	'onChange' | 'type' | 'children'
>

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
			<span
				className={styles.box}
				style={
					checked
						? { background: color, borderColor: color }
						: undefined
				}
				aria-hidden
			>
				{checked ? (
					<svg width='10' height='10' viewBox='0 0 10 10' fill='none'>
						<path
							d='M2 5.2L4.2 7.4L8 2.8'
							stroke='#fff'
							strokeWidth='1.6'
							strokeLinecap='round'
							strokeLinejoin='round'
						/>
					</svg>
				) : null}
			</span>
			<span className={styles.label}>{label}</span>
		</button>
	)
}
