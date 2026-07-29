'use client'

/** Быстрая правка ежемесячной оплаты группы. */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { formatGroupPrice } from '@/entities/group'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { updateGroupPriceAction } from '../api/updateGroupPriceAction'
import styles from './GroupPriceEdit.module.scss'

type GroupPriceEditProps = {
	groupId: string
	price: number
}

export function GroupPriceEdit({ groupId, price }: GroupPriceEditProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [value, setValue] = useState(String(price || ''))
	const [error, setError] = useState('')
	const [okMessage, setOkMessage] = useState('')

	const handleSave = () => {
		setError('')
		setOkMessage('')
		startTransition(async () => {
			const result = await updateGroupPriceAction({
				groupId,
				price: value,
			})
			if (!result.ok) {
				setError(result.error)
				return
			}
			setOkMessage('Сохранено')
			router.refresh()
		})
	}

	return (
		<section className={styles.root}>
			<header className={styles.head}>
				<h2 className={styles.title}>Оплата в месяц</h2>
				<strong className={styles.current}>{formatGroupPrice(price)}</strong>
			</header>

			<div className={styles.form}>
				<Input
					label='Сумма'
					name='groupPrice'
					value={value}
					onChange={event => setValue(event.target.value.replace(/\D/g, ''))}
					inputMode='numeric'
					autoComplete='off'
				/>
				<div className={styles.action}>
					<Button
						type='button'
						onClick={handleSave}
						disabled={isPending || !value.trim()}
					>
						Сохранить
					</Button>
				</div>
			</div>

			{error ? <p className={styles.error}>{error}</p> : null}
			{okMessage ? <p className={styles.ok}>{okMessage}</p> : null}
		</section>
	)
}
