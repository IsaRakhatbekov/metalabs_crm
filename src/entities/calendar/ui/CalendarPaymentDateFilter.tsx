'use client'

/** Фильтр оплат в календаре по диапазону плановой даты (query: paymentsFrom, paymentsTo). */

import { useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { DateRangeField } from '@/shared/ui/DateRangeField'
import styles from './CalendarPaymentDateFilter.module.scss'

export function CalendarPaymentDateFilter() {
	const router = useRouter()
	const pathname = usePathname()
	const searchParams = useSearchParams()
	const from = searchParams.get('paymentsFrom') ?? ''
	const to = searchParams.get('paymentsTo') ?? ''
	const [isOpen, setIsOpen] = useState(Boolean(from || to))

	const patch = (nextFrom: string, nextTo: string) => {
		const params = new URLSearchParams(searchParams.toString())
		if (nextFrom) params.set('paymentsFrom', nextFrom)
		else params.delete('paymentsFrom')
		if (nextTo) params.set('paymentsTo', nextTo)
		else params.delete('paymentsTo')
		const query = params.toString()
		router.push(query ? `${pathname}?${query}` : pathname, { scroll: false })
	}

	const reset = () => {
		setIsOpen(false)
		patch('', '')
	}

	return (
		<div className={styles.root}>
			<button
				type='button'
				className={[styles.toggle, isOpen ? styles.toggleActive : '']
					.filter(Boolean)
					.join(' ')}
				onClick={() => setIsOpen(current => !current)}
			>
				Даты оплат
			</button>

			{isOpen ? (
				<DateRangeField
					fromValue={from}
					toValue={to}
					onChangeFrom={value => patch(value, to)}
					onChangeTo={value => patch(from, value)}
				/>
			) : null}

			{from && to ? (
				<button type='button' className={styles.reset} onClick={reset}>
					Сбросить
				</button>
			) : null}
		</div>
	)
}
