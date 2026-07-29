'use client'

/** Кнопка смены оплаты группы — справа от суммы в мета-карточке. */

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { updateGroupPriceAction } from '../api/updateGroupPriceAction'
import styles from './GroupPriceEditButton.module.scss'

type GroupPriceEditButtonProps = {
	groupId: string
	price: number
	/** Мгновенно обновить UI до завершения router.refresh() */
	onSaved?: (price: number) => void
}

export function GroupPriceEditButton({
	groupId,
	price,
	onSaved,
}: GroupPriceEditButtonProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [open, setOpen] = useState(false)
	const [value, setValue] = useState(String(price || ''))
	const [error, setError] = useState('')

	useEffect(() => {
		if (!open) return
		setValue(String(price || ''))
		setError('')
	}, [open, price])

	const handleClose = () => {
		if (isPending) return
		setOpen(false)
		setError('')
	}

	const handleSave = () => {
		setError('')
		startTransition(async () => {
			const result = await updateGroupPriceAction({
				groupId,
				price: value,
			})
			if (!result.ok) {
				setError(result.error)
				return
			}
			onSaved?.(result.price)
			setOpen(false)
			router.refresh()
		})
	}

	return (
		<>
			<Button
				type='button'
				variant='secondary'
				className={styles.trigger}
				onClick={() => setOpen(true)}
			>
				Изменить оплату
			</Button>

			<Modal open={open} onClose={handleClose} title='Оплата в месяц'>
				<form
					className={styles.form}
					onSubmit={event => {
						event.preventDefault()
						handleSave()
					}}
				>
					<Input
						label='Сумма'
						name='groupPrice'
						value={value}
						onChange={event => setValue(event.target.value.replace(/\D/g, ''))}
						inputMode='numeric'
						autoComplete='off'
						disabled={isPending}
					/>

					{error ? <p className={styles.error}>{error}</p> : null}

					<div className={styles.actions}>
						<Button
							type='button'
							variant='secondary'
							onClick={handleClose}
							disabled={isPending}
						>
							Отмена
						</Button>
						<Button type='submit' disabled={isPending || !value.trim()}>
							{isPending ? 'Сохранение…' : 'Сохранить'}
						</Button>
					</div>
				</form>
			</Modal>
		</>
	)
}
