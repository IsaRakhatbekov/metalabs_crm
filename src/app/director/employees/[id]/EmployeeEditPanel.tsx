'use client'

/** Редактирование профиля сотрудника прямо с его карточки (имя/телефон/должность/раздел/логин/оклад). */

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import type {
	EmployeeAccessLevel,
	EmployeeFilterSection,
	EmployeeFull,
	SalaryType,
} from '@/entities/employee'
import type { EmployeeSectionFull } from '@/entities/employee-section'
import type { PositionFull } from '@/entities/position'
import { Button } from '@/shared/ui/Button'
import { EditIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { SalaryTypeFields } from '../SalaryTypeFields'
import { updateEmployeeAction } from '../updateEmployeeAction'
import formStyles from '../CreateEmployeePanel.module.scss'
import styles from './page.module.scss'

const NEW_POSITION = '__new__'
const NEW_SECTION = '__new__'

const ACCESS_LEVEL_OPTIONS = [
	{ value: 'full', label: 'Полный' },
	{ value: 'restricted', label: 'Ограниченный (без удаления и финансов)' },
]

type EmployeeEditPanelProps = {
	employee: EmployeeFull
	positions: PositionFull[]
	employeeSections: EmployeeSectionFull[]
	/** Сумма уроков в неделю по факт. группам — для живого расчёта ставки за урок */
	weeklyLessonsCount: number
}

export function EmployeeEditPanel({
	employee,
	positions,
	employeeSections,
	weeklyLessonsCount,
}: EmployeeEditPanelProps) {
	const router = useRouter()
	const [open, setOpen] = useState(false)
	const [isPending, startTransition] = useTransition()
	const [error, setError] = useState('')
	const [form, setForm] = useState({
		fullName: employee.fullName,
		phone: employee.phone,
		positionId: employee.positionId,
		newPositionName: '',
		login: employee.login,
		password: '',
		salaryType: employee.salaryType,
		salary: employee.salary != null ? String(employee.salary) : '',
		workNormDays: employee.workNormDays != null ? String(employee.workNormDays) : '',
		filterSection: employee.filterSection,
		newSectionName: '',
		accessLevel: employee.accessLevel,
	})

	const positionOptions = useMemo(
		() => [
			...positions.map(position => ({
				value: position.id,
				label: position.name,
			})),
			{ value: NEW_POSITION, label: 'Создать новую должность' },
		],
		[positions],
	)

	const isNewPosition = form.positionId === NEW_POSITION
	const selectedPosition = useMemo(
		() => positions.find(position => position.id === form.positionId) ?? null,
		[positions, form.positionId],
	)

	const needsCredentials =
		!isNewPosition &&
		(selectedPosition?.systemRole === 'mentor' ||
			selectedPosition?.systemRole === 'support' ||
			selectedPosition?.systemRole === 'manager')

	const showAccessLevel =
		!isNewPosition && selectedPosition?.systemRole === 'manager'

	const sectionOptions = useMemo(
		() => [
			{ value: 'all', label: 'Все' },
			...employeeSections.map(section => ({
				value: section.id,
				label: section.name,
			})),
			{ value: NEW_SECTION, label: 'Создать новый раздел' },
		],
		[employeeSections],
	)

	const isNewSection = form.filterSection === NEW_SECTION
	const newSectionRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		if (!isNewSection) return

		const frame = window.requestAnimationFrame(() => {
			newSectionRef.current?.scrollIntoView({
				behavior: 'smooth',
				block: 'nearest',
			})
			const input = newSectionRef.current?.querySelector('input')
			input?.focus()
		})

		return () => {
			window.cancelAnimationFrame(frame)
		}
	}, [isNewSection])

	const reset = () => {
		setForm({
			fullName: employee.fullName,
			phone: employee.phone,
			positionId: employee.positionId,
			newPositionName: '',
			login: employee.login,
			password: '',
			salaryType: employee.salaryType,
			salary: employee.salary != null ? String(employee.salary) : '',
			workNormDays: employee.workNormDays != null ? String(employee.workNormDays) : '',
			filterSection: employee.filterSection,
			newSectionName: '',
			accessLevel: employee.accessLevel,
		})
		setError('')
	}

	const close = () => {
		setOpen(false)
		reset()
	}

	const handleSave = () => {
		setError('')
		startTransition(async () => {
			const result = await updateEmployeeAction({
				employeeId: employee.id,
				fullName: form.fullName,
				phone: form.phone,
				positionId: form.positionId,
				newPositionName: isNewPosition ? form.newPositionName : undefined,
				login: needsCredentials ? form.login : '',
				password: needsCredentials ? form.password : '',
				salaryType: form.salaryType,
				salary: form.salaryType === 'piece' ? '' : form.salary,
				workNormDays: form.salaryType === 'workday' ? form.workNormDays : '',
				filterSection: form.filterSection as EmployeeFilterSection,
				newSectionName: isNewSection ? form.newSectionName : undefined,
				accessLevel: showAccessLevel ? form.accessLevel : undefined,
			})

			if (!result.ok) {
				setError(result.error)
				return
			}

			setOpen(false)
			router.refresh()
		})
	}

	if (!open) {
		return (
			<Button
				type='button'
				variant='secondary'
				className={styles.editTrigger}
				onClick={() => setOpen(true)}
			>
				<EditIcon size={16} />
				Редактировать
			</Button>
		)
	}

	return (
		<section className={formStyles.panel} aria-label='Редактирование сотрудника'>
			<div className={formStyles.grid}>
				<Input
					label='Имя'
					name='fullName'
					value={form.fullName}
					onChange={event =>
						setForm(current => ({ ...current, fullName: event.target.value }))
					}
					disabled={isPending}
					autoComplete='name'
				/>
				<Input
					label='Номер телефона'
					name='phone'
					type='tel'
					value={form.phone}
					onChange={event =>
						setForm(current => ({ ...current, phone: event.target.value }))
					}
					disabled={isPending}
					autoComplete='tel'
				/>
				<Select
					label='Должность'
					name='positionId'
					value={form.positionId}
					onChange={value =>
						setForm(current => ({
							...current,
							positionId: value,
							newPositionName:
								value === NEW_POSITION ? current.newPositionName : '',
						}))
					}
					options={positionOptions}
					disabled={isPending}
				/>
				{isNewPosition ? (
					<Input
						label='Новая должность'
						name='newPositionName'
						value={form.newPositionName}
						onChange={event =>
							setForm(current => ({
								...current,
								newPositionName: event.target.value,
							}))
						}
						disabled={isPending}
					/>
				) : null}
				{showAccessLevel ? (
					<Select
						label='Уровень доступа'
						name='accessLevel'
						value={form.accessLevel}
						onChange={value =>
							setForm(current => ({
								...current,
								accessLevel: value as EmployeeAccessLevel,
							}))
						}
						options={ACCESS_LEVEL_OPTIONS}
						disabled={isPending}
					/>
				) : null}
				<Select
					label='Раздел'
					name='filterSection'
					value={form.filterSection}
					onChange={value =>
						setForm(current => ({
							...current,
							filterSection: value as EmployeeFilterSection,
							newSectionName:
								value === NEW_SECTION ? current.newSectionName : '',
						}))
					}
					options={sectionOptions}
					disabled={isPending}
				/>
				{isNewSection ? (
					<div
						ref={newSectionRef}
						className={`${formStyles.newPositionField} ${formStyles.newPositionFlash}`}
					>
						<Input
							label='Новый раздел'
							name='newSectionName'
							value={form.newSectionName}
							onChange={event =>
								setForm(current => ({
									...current,
									newSectionName: event.target.value,
								}))
							}
							disabled={isPending}
						/>
					</div>
				) : null}
				{needsCredentials ? (
					<>
						<Input
							label='Логин'
							name='login'
							value={form.login}
							onChange={event =>
								setForm(current => ({ ...current, login: event.target.value }))
							}
							disabled={isPending || Boolean(form.login)}
							autoComplete='username'
						/>
						<Input
							label='Новый пароль'
							name='password'
							type='text'
							value={form.password}
							onChange={event =>
								setForm(current => ({
									...current,
									password: event.target.value,
								}))
							}
							disabled={isPending}
							autoComplete='new-password'
						/>
					</>
				) : null}
				<SalaryTypeFields
					salaryType={form.salaryType}
					salary={form.salary}
					workNormDays={form.workNormDays}
					weeklyLessonsCount={weeklyLessonsCount}
					disabled={isPending}
					onSalaryTypeChange={value =>
						setForm(current => ({ ...current, salaryType: value }))
					}
					onSalaryChange={value =>
						setForm(current => ({ ...current, salary: value }))
					}
					onWorkNormDaysChange={value =>
						setForm(current => ({ ...current, workNormDays: value }))
					}
				/>
			</div>

			{error ? <p className={formStyles.error}>{error}</p> : null}

			<div className={formStyles.actions}>
				<Button
					type='button'
					variant='secondary'
					onClick={close}
					disabled={isPending}
				>
					Отменить
				</Button>
				<Button type='button' onClick={handleSave} disabled={isPending}>
					{isPending ? 'Сохранение…' : 'Сохранить'}
				</Button>
			</div>
		</section>
	)
}
