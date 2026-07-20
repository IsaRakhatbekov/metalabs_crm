import styles from './Button.module.scss'

type ButtonVariant = 'primary' | 'secondary' | 'danger'

type ButtonProps = {
	variant?: ButtonVariant
	children: React.ReactNode
} & React.ButtonHTMLAttributes<HTMLButtonElement>

export function Button({
	variant = 'primary',
	children,
	className,
	type = 'button',
	...props
}: ButtonProps) {
	return (
		<button
			type={type}
			className={[styles.button, styles[variant], className]
				.filter(Boolean)
				.join(' ')}
			{...props}
		>
			{children}
		</button>
	)
}
