'use client'

/** Слои календаря директора: Уроки / Оплаты. */

import { CheckboxGroup } from '@/shared/ui/Checkbox'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

const LAYER_ITEMS = [
	{ id: 'lessons', label: 'Уроки', color: 'var(--color-primary)' },
	{ id: 'payments', label: 'Оплаты', color: '#F79009' },
] as const

function resolveLayers(layersParam: string | null): {
	lessons: boolean
	payments: boolean
} {
	if (!layersParam?.trim()) {
		return { lessons: true, payments: false }
	}

	const parts = new Set(
		layersParam
			.split(',')
			.map(part => part.trim())
			.filter(Boolean),
	)

	const lessons = parts.has('lessons')
	const payments = parts.has('payments')

	if (!lessons && !payments) {
		return { lessons: true, payments: false }
	}

	return { lessons, payments }
}

function buildLayersParam(lessons: boolean, payments: boolean): string {
	return [lessons ? 'lessons' : null, payments ? 'payments' : null]
		.filter(Boolean)
		.join(',')
}

export function DirectorCalendarLayers() {
	const router = useRouter()
	const pathname = usePathname()
	const searchParams = useSearchParams()
	const { lessons, payments } = resolveLayers(searchParams.get('layers'))

	const onCheckedChange = (id: string, next: boolean) => {
		let nextLessons = id === 'lessons' ? next : lessons
		let nextPayments = id === 'payments' ? next : payments

		if (!nextLessons && !nextPayments) {
			if (id === 'lessons') nextPayments = true
			else nextLessons = true
		}

		const params = new URLSearchParams(searchParams.toString())
		params.set('layers', buildLayersParam(nextLessons, nextPayments))
		router.push(`${pathname}?${params.toString()}`, { scroll: false })
	}

	return (
		<CheckboxGroup
			aria-label='Слои календаря'
			items={[...LAYER_ITEMS]}
			checked={{
				lessons,
				payments,
			}}
			onCheckedChange={onCheckedChange}
		/>
	)
}
