import styles from './Textarea.module.scss'

type TextareaProps = {
	label?: string
	error?: string
	hint?: string
} & React.TextareaHTMLAttributes<HTMLTextAreaElement>

export function Textarea({
	label,
	error,
	hint,
	id,
	className,
	...props
}: TextareaProps) {
	const textareaId = id ?? props.name

	return (
		<label className={styles.field}>
			{label ? <span className={styles.label}>{label}</span> : null}
			<textarea
				id={textareaId}
				className={[styles.textarea, error ? styles.invalid : '', className]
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
