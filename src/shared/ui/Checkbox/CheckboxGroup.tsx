import { Checkbox } from './Checkbox'
import styles from './Checkbox.module.scss'

export type CheckboxItem = {
	id: string
	label: string
	color: string
}

type CheckboxGroupProps = {
	items: CheckboxItem[]
	checked: Record<string, boolean>
	onCheckedChange: (id: string, next: boolean) => void
	'aria-label'?: string
	className?: string
}

export function CheckboxGroup({
	items,
	checked,
	onCheckedChange,
	'aria-label': ariaLabel,
	className,
}: CheckboxGroupProps) {
	return (
		<div
			className={[styles.group, className].filter(Boolean).join(' ')}
			role='group'
			aria-label={ariaLabel}
		>
			{items.map(item => (
				<Checkbox
					key={item.id}
					checked={Boolean(checked[item.id])}
					label={item.label}
					color={item.color}
					onCheckedChange={next => onCheckedChange(item.id, next)}
				/>
			))}
		</div>
	)
}
