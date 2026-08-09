'use client'

/**
 * Справочник причин ухода: список, добавить/переименовать/удалить.
 * Один компонент на оба раздела (студенты/сотрудники) — targetType задаёт,
 * какой список показывать и с каким типом создавать новые причины.
 * canManage=false (менеджер) прячет переименование/удаление — их разрешает
 * только директор на уровне action (см. leaveReasonActions.ts).
 */

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import {
	createLeaveReasonAction,
	deleteLeaveReasonAction,
	updateLeaveReasonAction,
} from '../api/leaveReasonActions'
import type { LeaveReasonFull, LeaveReasonTargetType } from '../model/types'
import { Button } from '@/shared/ui/Button'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { Input } from '@/shared/ui/Input'
import styles from './LeaveReasonsSettings.module.scss'

type LeaveReasonsSettingsProps = {
	targetType: LeaveReasonTargetType
	initialItems: LeaveReasonFull[]
	/** false — только просмотр и добавление, без переименования/удаления (менеджер) */
	canManage?: boolean
}

export function LeaveReasonsSettings({
	targetType,
	initialItems,
	canManage = true,
}: LeaveReasonsSettingsProps) {
	const router = useRouter()
	const [items, setItems] = useState(initialItems)
	const [label, setLabel] = useState('')
	const [error, setError] = useState('')
	const [editingId, setEditingId] = useState<string | null>(null)
	const [editLabel, setEditLabel] = useState('')
	const [isPending, startTransition] = useTransition()

	useEffect(() => {
		setItems(initialItems)
	}, [initialItems])

	const handleCreate = () => {
		setError('')
		startTransition(async () => {
			const result = await createLeaveReasonAction({ label, targetType })
			if (!result.ok) {
				setError(result.error)
				return
			}
			setLabel('')
			router.refresh()
		})
	}

	const startEdit = (item: LeaveReasonFull) => {
		setEditingId(item.id)
		setEditLabel(item.label)
		setError('')
	}

	const handleSave = (id: string) => {
		setError('')
		startTransition(async () => {
			const result = await updateLeaveReasonAction(id, { label: editLabel })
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
			const result = await deleteLeaveReasonAction(id)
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
					label='Причина'
					name={`leaveReasonLabel-${targetType}`}
					value={label}
					onChange={event => setLabel(event.target.value)}
					placeholder={
						targetType === 'student'
							? 'По финансовым причинам'
							: 'По собственному желанию'
					}
				/>
				<div className={styles.createAction}>
					<Button onClick={handleCreate} disabled={isPending}>
						Добавить причину
					</Button>
				</div>
			</div>

			{error ? <p className={styles.error}>{error}</p> : null}

			{items.length === 0 ? (
				<p className={styles.empty}>Причин пока нет</p>
			) : (
				<ul className={styles.list}>
					{items.map(item => (
						<li key={item.id} className={styles.row}>
							{editingId === item.id ? (
								<>
									<Input
										label='Причина'
										name={`edit-${item.id}`}
										value={editLabel}
										onChange={event => setEditLabel(event.target.value)}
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
									<p className={styles.itemName}>{item.label}</p>
									{canManage ? (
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
									) : null}
								</>
							)}
						</li>
					))}
				</ul>
			)}
		</div>
	)
}
