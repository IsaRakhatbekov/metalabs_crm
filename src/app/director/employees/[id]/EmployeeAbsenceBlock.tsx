'use client'

/** Отсутствия/замены сотрудника — влияют на вычет из зарплаты (см. entities/employee-attendance). */

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	createAbsenceRecordAction,
	deleteAbsenceRecordAction,
	type AbsenceRecordFull,
	type AbsenceType,
} from '@/entities/employee-attendance'
import { formatEmployeeSalary } from '@/entities/employee'
import { Button } from '@/shared/ui/Button'
import { Checkbox } from '@/shared/ui/Checkbox'
import { DateField } from '@/shared/ui/DateField'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import styles from './page.module.scss'

/**
 * 'extra-lesson' сюда не долетает — этот блок только про отсутствия, доп. занятия
 * фильтруются на уровне page.tsx и живут в отдельном разделе «Доп. занятия».
 * Ключ всё равно объявлен — для полноты Record<AbsenceType, string>.
 */
const TYPE_LABEL: Record<AbsenceType, string> = {
	'no-show': 'Не пришёл (прогул)',
	vacation: 'Отпуск',
	'day-off': 'Отгул',
	substitution: 'Замена',
	'extra-lesson': 'Доп. занятие',
	late: 'Опоздание',
}

/**
 * 'no-show' (Не пришёл) сознательно исключён из ручного выбора — с введением
 * фото-отметки прихода эти записи будет создавать система автоматически по
 * пропущенному чек-ину, а не человек руками (см. project-metalabs-employee-checkin).
 * Тип остаётся в модели и в TYPE_LABEL — старые и будущие авто-записи всё ещё
 * корректно отображаются в истории ниже.
 */
const TYPE_OPTIONS = [
	{ value: 'vacation', label: TYPE_LABEL.vacation },
	{ value: 'day-off', label: TYPE_LABEL['day-off'] },
	{ value: 'substitution', label: TYPE_LABEL.substitution },
]

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

type EmployeeAbsenceBlockProps = {
	employeeId: string
	records: AbsenceRecordFull[]
	/** Другие активные сотрудники — для выбора замещающего */
	otherEmployees: Array<{ id: string; fullName: string }>
}

export function EmployeeAbsenceBlock({
	employeeId,
	records,
	otherEmployees,
}: EmployeeAbsenceBlockProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [error, setError] = useState('')
	const [form, setForm] = useState({
		type: 'vacation' as AbsenceType,
		dateFrom: '',
		dateTo: '',
		substituteEmployeeId: '',
		paid: false,
		deductionAmount: '',
		substituteBonusAmount: '',
		comment: '',
	})

	const substituteOptions = otherEmployees.map(item => ({
		value: item.id,
		label: item.fullName,
	}))

	const reset = () =>
		setForm({
			type: 'vacation',
			dateFrom: '',
			dateTo: '',
			substituteEmployeeId: '',
			paid: false,
			deductionAmount: '',
			substituteBonusAmount: '',
			comment: '',
		})

	const handleAdd = () => {
		setError('')
		startTransition(async () => {
			const result = await createAbsenceRecordAction({
				employeeId,
				type: form.type,
				dateFrom: form.dateFrom,
				dateTo: form.dateTo || form.dateFrom,
				substituteEmployeeId: form.substituteEmployeeId || undefined,
				paid: form.type === 'no-show' ? false : form.paid,
				deductionAmount: Number(form.deductionAmount) || 0,
				substituteBonusAmount: Number(form.substituteBonusAmount) || 0,
				comment: form.comment,
			})

			if (!result.ok) {
				setError(result.error)
				return
			}

			reset()
			router.refresh()
		})
	}

	const handleDelete = (id: string) => {
		startTransition(async () => {
			await deleteAbsenceRecordAction(id, employeeId)
			router.refresh()
		})
	}

	const showDeduction = form.type !== 'substitution' && !form.paid
	const showPaidToggle = form.type === 'vacation' || form.type === 'day-off'
	const showSubstituteFields = form.type === 'substitution'

	const rows = [...records].sort((a, b) => b.dateFrom.localeCompare(a.dateFrom))

	return (
		<section className={styles.panel}>
			<div className={styles.panelHead}>
				<h2 className={styles.panelTitle}>Отсутствия и замены</h2>
				<span className={styles.panelCount}>{rows.length}</span>
			</div>

			<div className={styles.advanceForm}>
				<Select
					label='Тип'
					name='absenceType'
					value={form.type}
					onChange={value =>
						setForm(current => ({ ...current, type: value as AbsenceType }))
					}
					options={TYPE_OPTIONS}
					disabled={isPending}
				/>
				<DateField
					label='С даты'
					name='dateFrom'
					value={form.dateFrom}
					onChange={value => setForm(current => ({ ...current, dateFrom: value }))}
					disabled={isPending}
				/>
				<DateField
					label='По дату'
					name='dateTo'
					value={form.dateTo}
					onChange={value => setForm(current => ({ ...current, dateTo: value }))}
					disabled={isPending}
				/>

				{showSubstituteFields ? (
					<>
						<Select
							label='Кто заменял'
							name='substituteEmployeeId'
							value={form.substituteEmployeeId}
							onChange={value =>
								setForm(current => ({ ...current, substituteEmployeeId: value }))
							}
							options={substituteOptions}
							disabled={isPending}
						/>
						<Input
							label='Доплата замещающему'
							name='substituteBonusAmount'
							inputMode='numeric'
							value={form.substituteBonusAmount}
							onChange={event =>
								setForm(current => ({
									...current,
									substituteBonusAmount: event.target.value.replace(/\D/g, ''),
								}))
							}
							disabled={isPending}
						/>
					</>
				) : null}

				{showPaidToggle ? (
					<Checkbox
						label='Оплачивается (без вычета)'
						checked={form.paid}
						onCheckedChange={value =>
							setForm(current => ({ ...current, paid: value }))
						}
						disabled={isPending}
					/>
				) : null}

				{showDeduction ? (
					<Input
						label='Сумма вычета'
						name='deductionAmount'
						inputMode='numeric'
						value={form.deductionAmount}
						onChange={event =>
							setForm(current => ({
								...current,
								deductionAmount: event.target.value.replace(/\D/g, ''),
							}))
						}
						disabled={isPending}
					/>
				) : null}

				<Input
					label='Комментарий'
					name='comment'
					value={form.comment}
					onChange={event =>
						setForm(current => ({ ...current, comment: event.target.value }))
					}
					disabled={isPending}
				/>

				<div className={styles.advanceAction}>
					<Button
						type='button'
						onClick={handleAdd}
						disabled={isPending || !form.dateFrom}
					>
						Добавить
					</Button>
				</div>
			</div>

			{error ? <p className={styles.financeError}>{error}</p> : null}

			{rows.length === 0 ? (
				<p className={styles.empty}>Отсутствий не зафиксировано</p>
			) : (
				<>
					<div className={styles.historyHeader}>
						<span>Период</span>
						<span>Тип</span>
						<span>Детали</span>
					</div>
					<ul className={styles.historyList}>
						{rows.map(item => (
						<li key={item.id} className={styles.historyItem}>
							<span className={styles.historyDate}>
								{formatDate(item.dateFrom)}
								{item.dateTo !== item.dateFrom ? ` – ${formatDate(item.dateTo)}` : ''}
							</span>
							<strong className={styles.historyAmount}>
								{TYPE_LABEL[item.type]}
							</strong>
							<em className={styles.historyNote}>
								{item.type === 'substitution'
									? `Заменял: ${item.substituteEmployeeName ?? '—'}${
											item.substituteBonusAmount > 0
												? ` · доплата ${formatEmployeeSalary(item.substituteBonusAmount)}`
												: ''
										}`
									: item.paid
										? 'Оплачивается'
										: `Вычет ${formatEmployeeSalary(item.deductionAmount)}`}
								{item.comment ? ` · ${item.comment}` : ''}
							</em>
							<DeleteButton
								onClick={() => handleDelete(item.id)}
								disabled={isPending}
								aria-label='Удалить запись'
							/>
						</li>
						))}
					</ul>
				</>
			)}
		</section>
	)
}
