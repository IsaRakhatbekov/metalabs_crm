'use client'

/**
 * Общий редактор списка карточек с полями — переиспользуется для лучшего/
 * неэффективного контента, рекламных кампаний, выполненных задач, проблем и
 * целей на следующий период (5 разделов отчёта с одной и той же механикой
 * «добавить/удалить/заполнить поля»), чтобы не копировать один и тот же UI
 * пять раз.
 */

import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { Textarea } from '@/shared/ui/Textarea'
import { TrashIcon } from '@/shared/ui/icons'
import styles from './RepeatableItemsEditor.module.scss'

export type ItemFieldConfig<T> = {
	key: keyof T
	label: string
	type: 'text' | 'number' | 'textarea' | 'select'
	options?: { value: string; label: string }[]
}

type RepeatableItemsEditorProps<T extends { id: string }> = {
	items: T[]
	onChange: (items: T[]) => void
	fields: ItemFieldConfig<T>[]
	itemLabel: string
	emptyItem: Omit<T, 'id'>
}

function generateId(): string {
	return `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function RepeatableItemsEditor<T extends { id: string }>({
	items,
	onChange,
	fields,
	itemLabel,
	emptyItem,
}: RepeatableItemsEditorProps<T>) {
	const addItem = () => {
		onChange([...items, { ...emptyItem, id: generateId() } as T])
	}

	const removeItem = (id: string) => {
		onChange(items.filter(item => item.id !== id))
	}

	const updateItem = (id: string, key: keyof T, value: string | number) => {
		onChange(items.map(item => (item.id === id ? { ...item, [key]: value } : item)))
	}

	return (
		<div className={styles.root}>
			{items.length === 0 ? (
				<p className={styles.empty}>Пока ничего не добавлено</p>
			) : (
				items.map((item, index) => (
					<div key={item.id} className={styles.card}>
						<div className={styles.cardHead}>
							<span className={styles.cardTitle}>
								{itemLabel} {index + 1}
							</span>
							<button
								type='button'
								onClick={() => removeItem(item.id)}
								className={styles.removeButton}
								aria-label={`Удалить ${itemLabel.toLowerCase()} ${index + 1}`}
							>
								<TrashIcon size={16} />
							</button>
						</div>
						<div className={styles.fieldsGrid}>
							{fields.map(field => {
								const rawValue = item[field.key]
								const value =
									rawValue === undefined || rawValue === null ? '' : String(rawValue)

								if (field.type === 'select') {
									return (
										<Select
											key={String(field.key)}
											label={field.label}
											options={field.options ?? []}
											value={value}
											onChange={next => updateItem(item.id, field.key, next)}
										/>
									)
								}

								if (field.type === 'textarea') {
									return (
										<div key={String(field.key)} className={styles.fullWidth}>
											<Textarea
												label={field.label}
												value={value}
												onChange={event =>
													updateItem(item.id, field.key, event.target.value)
												}
												rows={2}
											/>
										</div>
									)
								}

								if (field.type === 'number') {
									return (
										<Input
											key={String(field.key)}
											label={field.label}
											type='text'
											inputMode='decimal'
											value={value}
											onChange={event =>
												updateItem(
													item.id,
													field.key,
													event.target.value.replace(/[^\d.]/g, ''),
												)
											}
										/>
									)
								}

								return (
									<Input
										key={String(field.key)}
										label={field.label}
										type='text'
										value={value}
										onChange={event => updateItem(item.id, field.key, event.target.value)}
									/>
								)
							})}
						</div>
					</div>
				))
			)}
			<Button type='button' variant='secondary' onClick={addItem}>
				+ Добавить: {itemLabel.toLowerCase()}
			</Button>
		</div>
	)
}
