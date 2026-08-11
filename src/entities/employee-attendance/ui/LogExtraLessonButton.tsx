'use client'

/**
 * Кнопка «Провели доп. урок» — фиксация доп. занятия сверх расписания прямо
 * со страницы группы (раньше был отдельный раздел «Доп. занятия» в меню,
 * убран — доступ к нему сохранён здесь же, где он реально нужен по контексту).
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { Select } from '@/shared/ui/Select'
import { createAbsenceRecordAction } from '../api/employeeAttendanceActions'
import styles from './LogExtraLessonButton.module.scss'

type LogExtraLessonButtonProps = {
	employees: Array<{ id: string; fullName: string }>
	students: Array<{ id: string; fullName: string }>
}

export function LogExtraLessonButton({ employees, students }: LogExtraLessonButtonProps) {
	const router = useRouter()
	const [open, setOpen] = useState(false)
	const [isPending, startTransition] = useTransition()
	const [error, setError] = useState('')
	const [form, setForm] = useState({
		employeeId: '',
		studentId: '',
		date: '',
		amount: '',
		comment: '',
	})

	if (employees.length === 0) return null

	const employeeOptions = employees.map(item => ({ value: item.id, label: item.fullName }))
	const studentOptions = students.map(item => ({ value: item.id, label: item.fullName }))
	const canSubmit = form.employeeId && form.studentId && form.date && Number(form.amount) > 0

	const reset = () => setForm({ employeeId: '', studentId: '', date: '', amount: '', comment: '' })

	const handleClose = () => {
		if (isPending) return
		setOpen(false)
		setError('')
		reset()
	}

	const handleSubmit = () => {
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
			setOpen(false)
			router.refresh()
		})
	}

	return (
		<>
			<Button type='button' variant='secondary' onClick={() => setOpen(true)}>
				Провели доп. урок
			</Button>

			<Modal open={open} onClose={handleClose} title='Доп. урок сверх расписания'>
				<div className={styles.form}>
					<Select
						label='Сотрудник'
						value={form.employeeId}
						onChange={value => setForm(current => ({ ...current, employeeId: value }))}
						options={employeeOptions}
						disabled={isPending}
					/>
					<Select
						label='Студент'
						value={form.studentId}
						onChange={value => setForm(current => ({ ...current, studentId: value }))}
						options={studentOptions}
						disabled={isPending}
					/>
					<DateField
						label='Дата'
						value={form.date}
						onChange={value => setForm(current => ({ ...current, date: value }))}
						disabled={isPending}
					/>
					<Input
						label='Сумма'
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
						value={form.comment}
						onChange={event =>
							setForm(current => ({ ...current, comment: event.target.value }))
						}
						disabled={isPending}
					/>
				</div>

				{error ? <p className={styles.error}>{error}</p> : null}

				<div className={styles.actions}>
					<Button type='button' variant='secondary' onClick={handleClose} disabled={isPending}>
						Отмена
					</Button>
					<Button type='button' onClick={handleSubmit} disabled={isPending || !canSubmit}>
						{isPending ? 'Сохранение…' : 'Записать'}
					</Button>
				</div>
			</Modal>
		</>
	)
}
