'use client'

/** Кнопка «+ Добавить событие» — открывает модалку с формой создания. */

import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Modal } from '@/shared/ui/Modal'
import { MarketingEventForm } from './MarketingEventForm'

type CreateMarketingEventButtonProps = {
	speakers: { id: string; fullName: string }[]
	groups: { id: string; name: string }[]
}

export function CreateMarketingEventButton({
	speakers,
	groups,
}: CreateMarketingEventButtonProps) {
	const [open, setOpen] = useState(false)

	return (
		<>
			<Button type='button' onClick={() => setOpen(true)}>
				+ Добавить событие
			</Button>

			<Modal open={open} onClose={() => setOpen(false)} title='Новое событие'>
				<MarketingEventForm
					speakers={speakers}
					groups={groups}
					onSuccess={() => setOpen(false)}
				/>
			</Modal>
		</>
	)
}
