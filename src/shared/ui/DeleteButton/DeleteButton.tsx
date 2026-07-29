import { TrashIcon } from '@/shared/ui/icons'
import styles from './DeleteButton.module.scss'

type DeleteButtonProps = {
	children?: React.ReactNode
	iconSize?: number
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>

export function DeleteButton({
	children = 'Удалить',
	iconSize = 16,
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
			<TrashIcon size={iconSize} className={styles.icon} />
			{children}
		</button>
	)
}
