import { TrashIcon } from '@/shared/ui/icons'
import styles from './DeleteButton.module.scss'

type DeleteButtonProps = {
	children?: React.ReactNode
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>

export function DeleteButton({
	children = 'Удалить',
	className,
	type = 'button',
	...props
}: DeleteButtonProps) {
	return (
		<button
			type={type}
			className={[styles.button, className].filter(Boolean).join(' ')}
			{...props}
		>
			<TrashIcon size={16} className={styles.icon} />
			{children}
		</button>
	)
}
