import styles from './Input.module.scss'

type InputProps = {
	label?: string
	error?: string
	hint?: string
} & React.InputHTMLAttributes<HTMLInputElement>

export function Input({
	label,
	error,
	hint,
	id,
	className,
	...props
}: InputProps) {
	const inputId = id ?? props.name

	return (
		<label className={styles.field}>
			{label ? <span className={styles.label}>{label}</span> : null}
			<input
				id={inputId}
				className={[styles.input, error ? styles.invalid : '', className]
					.filter(Boolean)
					.join(' ')}
				aria-invalid={Boolean(error)}
				{...props}
			/>
			{error ? <span className={styles.error}>{error}</span> : null}
			{!error && hint ? <span className={styles.hint}>{hint}</span> : null}
		</label>
	)
}
