'use client'

/** Кнопка «+ Поставить задачу» — открывает модалку с формой создания. */

import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Modal } from '@/shared/ui/Modal'
import { MarketingTaskForm } from './MarketingTaskForm'

export function CreateMarketingTaskButton() {
	const [open, setOpen] = useState(false)

	return (
		<>
			<Button type='button' onClick={() => setOpen(true)}>
				+ Поставить задачу
			</Button>

			<Modal open={open} onClose={() => setOpen(false)} title='Новая задача СММ'>
				<MarketingTaskForm onSuccess={() => setOpen(false)} />
			</Modal>
		</>
	)
}
