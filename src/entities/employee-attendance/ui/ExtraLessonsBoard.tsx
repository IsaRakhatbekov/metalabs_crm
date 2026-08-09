'use client'

/**
 * Доп. занятия сверх расписания группы — ментор/саппорт мог позаниматься с любым
 * студентом школы (не обязательно из своей группы). Надбавка прибавляется к
 * зарплате (см. entities/employee/model/calcEmployeeFinance.ts).
 */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { formatEmployeeSalary } from '@/entities/employee'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import {
	createAbsenceRecordAction,
	deleteAbsenceRecordAction,
} from '../api/employeeAttendanceActions'
import type { AbsenceRecordFull } from '../model/types'
import styles from './ExtraLessonsBoard.module.scss'

function formatDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

type ExtraLessonsBoardProps = {
	records: AbsenceRecordFull[]
	employees: Array<{ id: string; fullName: string }>
	students: Array<{ id: string; fullName: string }>
	/** null — у роли ещё нет страницы карточки сотрудника, имя выводится обычным текстом */
	employeeBasePath: string | null
}

export function ExtraLessonsBoard({
	records,
	employees,
	students,
	employeeBasePath,
}: ExtraLessonsBoardProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [error, setError] = useState('')
	const [form, setForm] = useState({
		employeeId: '',
		studentId: '',
		date: '',
		amount: '',
		comment: '',
	})

	const employeeOptions = employees.map(item => ({
		value: item.id,
		label: item.fullName,
	}))
	const studentOptions = students.map(item => ({
		value: item.id,
		label: item.fullName,
	}))

	const reset = () =>
		setForm({ employeeId: '', studentId: '', date: '', amount: '', comment: '' })

	const handleAdd = () => {
		setError('')
		startTransition(async () => {
			const result = await createAbsenceRecordAction({
				employeeId: form.employeeId,
				type: 'extra-lesson',
				dateFrom: form.date,
				dateTo: form.date,
				paid: true,
				deductionAmount: 0,
				substituteBonusAmount: 0,
				studentId: form.studentId,
				extraLessonAmount: Number(form.amount) || 0,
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

	const handleDelete = (id: string, employeeId: string) => {
		startTransition(async () => {
			await deleteAbsenceRecordAction(id, employeeId)
			router.refresh()
		})
	}

	const rows = [...records].sort((a, b) => b.dateFrom.localeCompare(a.dateFrom))
	const canSubmit = form.employeeId && form.studentId && form.date && Number(form.amount) > 0

	return (
		<section className={styles.panel}>
			<div className={styles.form}>
				<Select
					label='Сотрудник'
					name='employeeId'
					value={form.employeeId}
					onChange={value => setForm(current => ({ ...current, employeeId: value }))}
					options={employeeOptions}
					disabled={isPending}
				/>
				<Select
					label='Студент'
					name='studentId'
					value={form.studentId}
					onChange={value => setForm(current => ({ ...current, studentId: value }))}
					options={studentOptions}
					disabled={isPending}
				/>
				<DateField
					label='Дата'
					name='date'
					value={form.date}
					onChange={value => setForm(current => ({ ...current, date: value }))}
					disabled={isPending}
				/>
				<Input
					label='Сумма'
					name='amount'
					inputMode='numeric'
					value={form.amount}
					onChange={event =>
						setForm(current => ({
							...current,
							amount: event.target.value.replace(/\D/g, ''),
						}))
					}
					disabled={isPending}
				/>
				<Input
					label='Комментарий'
					name='comment'
					value={form.comment}
					onChange={event =>
						setForm(current => ({ ...current, comment: event.target.value }))
					}
					disabled={isPending}
				/>
				<div className={styles.action}>
					<Button type='button' onClick={handleAdd} disabled={isPending || !canSubmit}>
						Добавить
					</Button>
				</div>
			</div>

			{error ? <p className={styles.error}>{error}</p> : null}

			{rows.length === 0 ? (
				<p className={styles.empty}>Доп. занятий ещё не зафиксировано</p>
			) : (
				<>
					<div className={styles.header}>
						<span>Дата</span>
						<span>Сотрудник</span>
						<span>Студент</span>
						<span>Сумма</span>
						<span>Комментарий</span>
					</div>
					<ul className={styles.list}>
						{rows.map(item => (
						<li key={item.id} className={styles.item}>
							<span className={styles.date}>{formatDate(item.dateFrom)}</span>
							{employeeBasePath ? (
								<Link
									href={`${employeeBasePath}/${item.employeeId}`}
									className={styles.employeeLink}
								>
									{item.employeeName}
								</Link>
							) : (
								<span className={styles.employeeLink}>{item.employeeName}</span>
							)}
							<span className={styles.student}>{item.studentName}</span>
							<strong className={styles.amount}>
								{formatEmployeeSalary(item.extraLessonAmount)}
							</strong>
							{item.comment ? <em className={styles.comment}>{item.comment}</em> : null}
							<DeleteButton
								onClick={() => handleDelete(item.id, item.employeeId)}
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
