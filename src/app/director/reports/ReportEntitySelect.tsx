'use client'

/** Выбор сущности для отчёта через query-параметр. */

import { useRouter } from 'next/navigation'
import { Select, type SelectOption } from '@/shared/ui/Select'
import styles from '../page.module.scss'

type ReportEntitySelectProps = {
	label: string
	paramName: string
	basePath: string
	options: SelectOption[]
	value: string
	placeholder: string
}

export function ReportEntitySelect({
	label,
	paramName,
	basePath,
	options,
	value,
	placeholder,
}: ReportEntitySelectProps) {
	const router = useRouter()

	return (
		<div className={styles.toolbarSelect}>
			<Select
				label={label}
				options={options}
				value={value}
				placeholder={placeholder}
				onChange={next => {
					if (!next) {
						router.push(basePath)
						return
					}
					router.push(`${basePath}?${paramName}=${encodeURIComponent(next)}`)
				}}
			/>
		</div>
	)
}
