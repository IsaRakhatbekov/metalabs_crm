'use client'

/**
 * Единый тулбар фильтров отчёта «Финансы за месяц» — на всю ширину.
 * Один компонент, а не несколько: если бы каждый фильтр сам пушил URL,
 * они бы затирали значения друг друга (router.push не мёржит query сам).
 */

import { useRouter } from 'next/navigation'
import type { CheckboxItem } from '@/shared/ui/Checkbox'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import { Button } from '@/shared/ui/Button'
import { DateRangeField } from '@/shared/ui/DateRangeField'
import { Select, type SelectOption } from '@/shared/ui/Select'
import styles from './FinanceFiltersBar.module.scss'

export type FinanceReportType = 'income' | 'expense' | 'both'
export type FinanceMethodFilter = '' | 'cash' | 'online'
export type FinanceSourceFilter = '' | 'manual' | 'telegram'

export type FinanceFiltersValue = {
	month: string
	from: string
	to: string
	type: FinanceReportType
	method: FinanceMethodFilter
	groupId: string
	studentId: string
	categoryIds: string[]
	employeeId: string
	source: FinanceSourceFilter
}

type FinanceFiltersBarProps = {
	value: FinanceFiltersValue
	monthOptions: SelectOption[]
	groupOptions: SelectOption[]
	studentOptions: SelectOption[]
	employeeOptions: SelectOption[]
	categoryItems: CheckboxItem[]
}

const TYPE_OPTIONS: SelectOption[] = [
	{ value: 'both', label: 'Доходы и расходы' },
	{ value: 'income', label: 'Только доходы' },
	{ value: 'expense', label: 'Только расходы' },
]

const METHOD_OPTIONS: SelectOption[] = [
	{ value: '', label: 'Все способы' },
	{ value: 'cash', label: 'Наличные' },
	{ value: 'online', label: 'Онлайн' },
]

const SOURCE_OPTIONS: SelectOption[] = [
	{ value: '', label: 'Все источники' },
	{ value: 'manual', label: 'Вручную' },
	{ value: 'telegram', label: 'Telegram' },
]

function withAllOption(options: SelectOption[], allLabel: string): SelectOption[] {
	return [{ value: '', label: allLabel }, ...options]
}

export function FinanceFiltersBar({
	value,
	monthOptions,
	groupOptions,
	studentOptions,
	employeeOptions,
	categoryItems,
}: FinanceFiltersBarProps) {
	const router = useRouter()

	const push = (patch: Partial<FinanceFiltersValue>) => {
		const next = { ...value, ...patch }
		const params = new URLSearchParams()
		if (next.month) params.set('month', next.month)
		if (next.from) params.set('from', next.from)
		if (next.to) params.set('to', next.to)
		if (next.type !== 'both') params.set('type', next.type)
		if (next.method) params.set('method', next.method)
		if (next.groupId) params.set('groupId', next.groupId)
		if (next.studentId) params.set('studentId', next.studentId)
		if (next.categoryIds.length > 0) {
			params.set('categoryIds', next.categoryIds.join(','))
		}
		if (next.employeeId) params.set('employeeId', next.employeeId)
		if (next.source) params.set('source', next.source)
		router.push(`/director/reports/finance?${params.toString()}`)
	}

	const showIncomeFilters = value.type !== 'expense'
	const showExpenseFilters = value.type !== 'income'

	const checkedCategories = Object.fromEntries(
		value.categoryIds.map(id => [id, true]),
	)

	const hasAnyFilter =
		value.from ||
		value.to ||
		value.type !== 'both' ||
		value.method ||
		value.groupId ||
		value.studentId ||
		value.categoryIds.length > 0 ||
		value.employeeId ||
		value.source

	return (
		<div className={styles.bar}>
			<div className={styles.row}>
				<div className={styles.field}>
					<Select
						label='Месяц'
						options={monthOptions}
						value={value.month}
						placeholder='Месяц'
						onChange={next => push({ month: next })}
					/>
				</div>

				<div className={styles.field}>
					<DateRangeField
						label='За период (от — до)'
						fromValue={value.from}
						toValue={value.to}
						onChangeFrom={next => push({ from: next })}
						onChangeTo={next => push({ to: next })}
					/>
				</div>

				<div className={styles.field}>
					<Select
						label='Показывать'
						options={TYPE_OPTIONS}
						value={value.type}
						onChange={next => push({ type: next as FinanceReportType })}
					/>
				</div>

				{hasAnyFilter ? (
					<Button
						variant='secondary'
						onClick={() =>
							push({
								from: '',
								to: '',
								type: 'both',
								method: '',
								groupId: '',
								studentId: '',
								categoryIds: [],
								employeeId: '',
								source: '',
							})
						}
					>
						Сбросить фильтры
					</Button>
				) : null}
			</div>

			{showIncomeFilters ? (
				<div className={styles.row}>
					<span className={styles.rowLabel}>Доходы:</span>
					<div className={styles.field}>
						<Select
							label='Способ оплаты'
							options={METHOD_OPTIONS}
							value={value.method}
							onChange={next => push({ method: next as FinanceMethodFilter })}
						/>
					</div>
					<div className={styles.field}>
						<Select
							label='Группа'
							options={withAllOption(groupOptions, 'Все группы')}
							value={value.groupId}
							onChange={next => push({ groupId: next, studentId: '' })}
						/>
					</div>
					<div className={styles.field}>
						<Select
							label='Студент'
							options={withAllOption(studentOptions, 'Все студенты')}
							value={value.studentId}
							onChange={next => push({ studentId: next })}
						/>
					</div>
				</div>
			) : null}

			{showExpenseFilters ? (
				<div className={styles.row}>
					<span className={styles.rowLabel}>Расходы:</span>
					<div className={styles.field}>
						<Select
							label='Сотрудник'
							options={withAllOption(employeeOptions, 'Все сотрудники')}
							value={value.employeeId}
							onChange={next => push({ employeeId: next })}
						/>
					</div>
					<div className={styles.field}>
						<Select
							label='Источник записи'
							options={SOURCE_OPTIONS}
							value={value.source}
							onChange={next => push({ source: next as FinanceSourceFilter })}
						/>
					</div>
					{categoryItems.length > 0 ? (
						<div className={styles.categories}>
							<span className={styles.categoriesLabel}>Категории</span>
							<CheckboxGroup
								items={categoryItems}
								checked={checkedCategories}
								onCheckedChange={(id, next) => {
									const nextIds = next
										? [...value.categoryIds, id]
										: value.categoryIds.filter(item => item !== id)
									push({ categoryIds: nextIds })
								}}
							/>
						</div>
					) : null}
				</div>
			) : null}
		</div>
	)
}
