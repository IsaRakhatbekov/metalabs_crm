'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import {
	createClassroomAction,
	deleteClassroomAction,
	updateClassroomAction,
	type ClassroomFull,
} from '@/entities/classroom'
import { Button } from '@/shared/ui/Button'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { PlusIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/Input'
import styles from './page.module.scss'

type ClassroomsSettingsProps = {
	initialItems: ClassroomFull[]
}

export function ClassroomsSettings({ initialItems }: ClassroomsSettingsProps) {
	const router = useRouter()
	const [items, setItems] = useState(initialItems)
	const [name, setName] = useState('')
	const [error, setError] = useState('')
	const [editingId, setEditingId] = useState<string | null>(null)
	const [editName, setEditName] = useState('')
	const [isPending, startTransition] = useTransition()

	useEffect(() => {
		setItems(initialItems)
	}, [initialItems])

	const handleCreate = () => {
		setError('')
		startTransition(async () => {
			const result = await createClassroomAction({ name })
			if (!result.ok) {
				setError(result.error)
				return
			}
			setName('')
			router.refresh()
		})
	}

	const startEdit = (item: ClassroomFull) => {
		setEditingId(item.id)
		setEditName(item.name)
		setError('')
	}

	const handleSave = (id: string) => {
		setError('')
		startTransition(async () => {
			const result = await updateClassroomAction(id, { name: editName })
			if (!result.ok) {
				setError(result.error)
				return
			}
			setEditingId(null)
			router.refresh()
		})
	}

	const handleDelete = (id: string) => {
		setError('')
		startTransition(async () => {
			const result = await deleteClassroomAction(id)
			if (!result.ok) {
				setError(result.error)
				return
			}
			router.refresh()
		})
	}

	return (
		<div className={styles.panel}>
			<div className={styles.createRow}>
				<Input
					label='Название или номер'
					name='classroomName'
					value={name}
					onChange={event => setName(event.target.value)}
					placeholder='Ауд. 4'
				/>
				<div className={styles.createAction}>
					<Button onClick={handleCreate} disabled={isPending}>
						Создать аудиторию
						<PlusIcon size={16} />
					</Button>
				</div>
			</div>

			{error ? <p className={styles.error}>{error}</p> : null}

			{items.length === 0 ? (
				<p className={styles.empty}>Аудиторий пока нет</p>
			) : (
				<ul className={styles.list}>
					{items.map(item => (
						<li key={item.id} className={styles.row}>
							{editingId === item.id ? (
								<>
									<Input
										label='Название'
										name={`edit-${item.id}`}
										value={editName}
										onChange={event => setEditName(event.target.value)}
									/>
									<div className={styles.rowActions}>
										<Button
											onClick={() => handleSave(item.id)}
											disabled={isPending}
										>
											Сохранить
										</Button>
										<Button
											variant='secondary'
											onClick={() => setEditingId(null)}
										>
											Отмена
										</Button>
									</div>
								</>
							) : (
								<>
									<p className={styles.itemName}>{item.name}</p>
									<div className={styles.rowActions}>
										<Button
											variant='secondary'
											onClick={() => startEdit(item)}
										>
											Изменить
										</Button>
										<DeleteButton
											onClick={() => handleDelete(item.id)}
											disabled={isPending}
										/>
									</div>
								</>
							)}
						</li>
					))}
				</ul>
			)}
		</div>
	)
}
