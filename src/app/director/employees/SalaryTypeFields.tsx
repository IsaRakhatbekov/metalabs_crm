'use client'

/**
 * Общий блок полей зарплаты для создания/редактирования сотрудника —
 * переиспользуется в DirectorEmployeesBoard (список) и EmployeeEditPanel (карточка).
 * Оклад не обязателен для сдельного типа, ставка за урок/день считается и
 * показывается сразу же при вводе оклада (см. calcLessonRate/calcDayRate).
 */

import { calcDayRate, calcLessonRate, formatEmployeeSalary, type SalaryType } from '@/entities/employee'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import styles from './CreateEmployeePanel.module.scss'

const SALARY_TYPE_OPTIONS = [
	{ value: 'lesson', label: 'По урокам (ментор/саппорт)' },
	{ value: 'workday', label: 'По рабочим дням' },
	{ value: 'piece', label: 'Сдельная (за выполненную работу)' },
]

const DEFAULT_WORK_NORM_DAYS = '22'

type SalaryTypeFieldsProps = {
	salaryType: SalaryType
	salary: string
	workNormDays: string
	/** Сумма уроков в неделю по факт. группам сотрудника — 0, если групп ещё нет (например при создании) */
	weeklyLessonsCount?: number
	disabled?: boolean
	onSalaryTypeChange: (value: SalaryType) => void
	onSalaryChange: (value: string) => void
	onWorkNormDaysChange: (value: string) => void
}

export function SalaryTypeFields({
	salaryType,
	salary,
	workNormDays,
	weeklyLessonsCount = 0,
	disabled,
	onSalaryTypeChange,
	onSalaryChange,
	onWorkNormDaysChange,
}: SalaryTypeFieldsProps) {
	const salaryNumber = salary ? Number(salary) : null
	const workNormDaysNumber = workNormDays ? Number(workNormDays) : null

	return (
		<>
			<Select
				label='Тип зарплаты'
				name='salaryType'
				value={salaryType}
				onChange={value => {
					const next = value as SalaryType
					onSalaryTypeChange(next)
					if (next === 'workday' && !workNormDays) {
						onWorkNormDaysChange(DEFAULT_WORK_NORM_DAYS)
					}
				}}
				options={SALARY_TYPE_OPTIONS}
				disabled={disabled}
			/>

			{salaryType !== 'piece' ? (
				<Input
					label='Оклад'
					name='salary'
					type='text'
					inputMode='numeric'
					value={salary}
					onChange={event => onSalaryChange(event.target.value.replace(/\D/g, ''))}
					disabled={disabled}
				/>
			) : null}

			{salaryType === 'workday' ? (
				<Input
					label='Норма рабочих дней в месяц'
					name='workNormDays'
					type='text'
					inputMode='numeric'
					value={workNormDays}
					onChange={event =>
						onWorkNormDaysChange(event.target.value.replace(/\D/g, ''))
					}
					disabled={disabled}
				/>
			) : null}

			{salaryType === 'lesson' ? (
				<p className={styles.rateHint}>
					{weeklyLessonsCount > 0 && salaryNumber ? (
						<>
							Ставка за урок:{' '}
							<span className={styles.rateHintValue}>
								{formatEmployeeSalary(
									Math.round(calcLessonRate(salaryNumber, weeklyLessonsCount)),
								)}
							</span>{' '}
							(при {weeklyLessonsCount} уроках в неделю по текущим группам)
						</>
					) : (
						'Ставка за урок появится после назначения сотрудника на группы'
					)}
				</p>
			) : null}

			{salaryType === 'workday' ? (
				<p className={styles.rateHint}>
					{workNormDaysNumber && salaryNumber ? (
						<>
							Ставка за день:{' '}
							<span className={styles.rateHintValue}>
								{formatEmployeeSalary(
									Math.round(calcDayRate(salaryNumber, workNormDaysNumber)),
								)}
							</span>
						</>
					) : (
						'Укажите оклад и норму дней, чтобы увидеть ставку за день'
					)}
				</p>
			) : null}

			{salaryType === 'piece' ? (
				<p className={styles.rateHint}>
					Фиксированного оклада нет — сумма к выплате копится из сдельных выплат
					за сделанную работу (можно добавлять вручную или через Telegram-бота).
				</p>
			) : null}
		</>
	)
}
