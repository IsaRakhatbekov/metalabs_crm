'use client'

/** Деталка группы: просмотр, редактирование, прогресс курса. */

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	calcGroupEndDate,
	deleteGroupAction,
	type GroupFull,
	type GroupStatus,
	updateGroup,
} from '@/entities/group'
import { type StudentFull, StudentCard } from '@/entities/student'
import { BackLink } from '@/shared/ui/BackLink'
import { Button } from '@/shared/ui/Button'
import { DatePicker } from '@/shared/ui/DatePicker'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { ProgressBar } from '@/shared/ui/ProgressBar'
import { Select } from '@/shared/ui/Select'
import { TimePicker } from '@/shared/ui/TimePicker'
import formStyles from '../page.module.scss'
import styles from './page.module.scss'

const WEEKDAY_OPTIONS = [
	{ value: 'mon', label: 'Пн' },
	{ value: 'tue', label: 'Вт' },
	{ value: 'wed', label: 'Ср' },
	{ value: 'thu', label: 'Чт' },
	{ value: 'fri', label: 'Пт' },
	{ value: 'sat', label: 'Сб' },
	{ value: 'sun', label: 'Вс' },
] as const

const DURATION_OPTIONS = Array.from({ length: 12 }, (_, index) => index + 1)

const WEEKDAY_PATTERNS: Record<string, string[]> = {
	mon: ['mon', 'wed', 'fri'],
	tue: ['tue', 'thu', 'sat'],
}

const STATUS_OPTIONS = [
	{ value: 'planned', label: 'Запланирована' },
	{ value: 'active', label: 'Активна' },
	{ value: 'completed', label: 'Завершена' },
	{ value: 'archived', label: 'В архиве' },
]

function formatDisplayDate(value: string): string {
	if (!value) return ''
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function formatDurationLabel(months: number): string {
	if (months === 1) return '1 месяц'
	if (months >= 2 && months <= 4) return `${months} месяца`
	return `${months} месяцев`
}

function getMonthsBetween(start: string, end: string): number {
	const [startYear, startMonth] = start.split('-').map(Number)
	const [endYear, endMonth] = end.split('-').map(Number)

	if (!startYear || !startMonth || !endYear || !endMonth) return 1

	const months = (endYear - startYear) * 12 + (endMonth - startMonth)
	return Math.min(12, Math.max(1, months || 1))
}

function normalizeTime(value: string): string {
	return value.split('-')[0]?.trim() || value
}

function getStatusLabel(status: GroupStatus): string {
	return STATUS_OPTIONS.find(option => option.value === status)?.label ?? status
}

type GroupDetailsClientProps = {
	group: GroupFull
	students: StudentFull[]
	courseProgress: number
}

export function GroupDetailsClient({
	group: initialGroup,
	students,
	courseProgress,
}: GroupDetailsClientProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [group, setGroup] = useState(initialGroup)
	const [isEditing, setIsEditing] = useState(false)
	const [isDeleteOpen, setIsDeleteOpen] = useState(false)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [formError, setFormError] = useState('')
	const [deleteError, setDeleteError] = useState('')
	const [name, setName] = useState(initialGroup.name)
	const [status, setStatus] = useState<GroupStatus>(initialGroup.status)
	const [startDate, setStartDate] = useState(initialGroup.dates.start)
	const [selectedDays, setSelectedDays] = useState<string[]>(
		initialGroup.schedule.days,
	)
	const [time, setTime] = useState(normalizeTime(initialGroup.schedule.time))
	const [durationMonths, setDurationMonths] = useState<number | null>(
		getMonthsBetween(initialGroup.dates.start, initialGroup.dates.end),
	)
	const [mentorId, setMentorId] = useState(
		initialGroup.mentor.id === 'unassigned' ? '' : initialGroup.mentor.id,
	)
	const [supportId, setSupportId] = useState(
		initialGroup.support.id === 'unassigned' ? '' : initialGroup.support.id,
	)
	const [hoveredDay, setHoveredDay] = useState<string | null>(null)
	const [codeCopied, setCodeCopied] = useState(false)

	const previewDays = hoveredDay ? WEEKDAY_PATTERNS[hoveredDay] : null
	const endDate =
		startDate && durationMonths
			? calcGroupEndDate(startDate, durationMonths)
			: ''

	const fillFromGroup = (source: GroupFull = group) => {
		setName(source.name)
		setStatus(source.status)
		setStartDate(source.dates.start)
		setSelectedDays(source.schedule.days)
		setTime(normalizeTime(source.schedule.time))
		setDurationMonths(getMonthsBetween(source.dates.start, source.dates.end))
		setMentorId(source.mentor.id === 'unassigned' ? '' : source.mentor.id)
		setSupportId(source.support.id === 'unassigned' ? '' : source.support.id)
		setHoveredDay(null)
		setFormError('')
	}

	const handleCancelEdit = () => {
		fillFromGroup(group)
		setIsEditing(false)
	}

	const handleCopyCode = async () => {
		try {
			await navigator.clipboard.writeText(group.code)
			setCodeCopied(true)
			window.setTimeout(() => setCodeCopied(false), 1600)
		} catch {
			setCodeCopied(false)
		}
	}

	const handleSave = async () => {
		setFormError('')

		if (!name.trim()) {
			setFormError('Укажите название группы')
			return
		}

		if (!startDate || !endDate || !durationMonths) {
			setFormError('Выберите дату начала и длительность курса')
			return
		}

		if (selectedDays.length === 0) {
			setFormError('Выберите дни недели')
			return
		}

		if (!time) {
			setFormError('Выберите время занятия')
			return
		}

		setIsSubmitting(true)

		try {
			const updated = await updateGroup(group.id, {
				name: name.trim(),
				status,
				dates: {
					start: startDate,
					end: endDate,
				},
				schedule: {
					days: selectedDays,
					time,
				},
				mentor: mentorId
					? { id: mentorId, name: group.mentor.name }
					: { id: 'unassigned', name: 'Не назначен' },
				support: supportId
					? { id: supportId, name: group.support.name }
					: { id: 'unassigned', name: 'Не назначен' },
			})

			if (!updated) {
				setFormError('Группа не найдена')
				return
			}

			setGroup(updated)
			fillFromGroup(updated)
			setIsEditing(false)
			router.refresh()
		} catch {
			setFormError('Не удалось сохранить группу')
		} finally {
			setIsSubmitting(false)
		}
	}

	const handleDelete = () => {
		setDeleteError('')
		startTransition(async () => {
			const deleted = await deleteGroupAction(group.id)

			if (!deleted) {
				setDeleteError('Не удалось удалить группу')
				return
			}

			setIsDeleteOpen(false)
			router.push('/manager/groups')
			router.refresh()
		})
	}

	const toggleDay = (day: string) => {
		const pattern = WEEKDAY_PATTERNS[day]

		if (pattern) {
			const allSelected = pattern.every(item => selectedDays.includes(item))

			setSelectedDays(prev =>
				allSelected
					? prev.filter(item => !pattern.includes(item))
					: [...new Set([...prev, ...pattern])],
			)
			return
		}

		setSelectedDays(prev =>
			prev.includes(day) ? prev.filter(item => item !== day) : [...prev, day],
		)
	}

	return (
		<section className={styles.section}>
			<BackLink href='/manager/groups'>К списку групп</BackLink>

			{isEditing ? (
				<div className={formStyles.createForm}>
					<Input
						label='Название'
						name='name'
						value={name}
						onChange={event => setName(event.target.value)}
					/>

					<Select
						label='Статус'
						name='status'
						value={status}
						onChange={value => setStatus(value as GroupStatus)}
						options={STATUS_OPTIONS}
					/>

					<div className={formStyles.scheduleRow}>
						<div className={formStyles.calendarColumn}>
							<DatePicker
								label='Дата начала'
								name='start'
								value={startDate}
								onChange={setStartDate}
							/>
							{endDate ? (
								<p className={formStyles.endDate}>
									Дата окончания:{' '}
									<span>{formatDisplayDate(endDate)}</span>
								</p>
							) : null}
						</div>

						<div className={formStyles.weekdaysColumn}>
							<span className={formStyles.columnLabel}>
								Выберите дни недели
							</span>
							<p className={formStyles.columnHint}>
								Пн → Ср, Пт · Вт → Чт, Сб
							</p>
							<div className={formStyles.weekdaysList}>
								{WEEKDAY_OPTIONS.map(day => {
									const isActive = selectedDays.includes(day.value)
									const isPreview = previewDays?.includes(day.value) ?? false

									return (
										<button
											key={day.value}
											type='button'
											className={[
												formStyles.weekdayButton,
												isActive ? formStyles.weekdayActive : '',
												!isActive && isPreview ? formStyles.weekdayPreview : '',
											]
												.filter(Boolean)
												.join(' ')}
											aria-pressed={isActive}
											onClick={() => toggleDay(day.value)}
											onMouseEnter={() => setHoveredDay(day.value)}
											onMouseLeave={() => setHoveredDay(null)}
										>
											{day.label}
										</button>
									)
								})}
							</div>
						</div>

						<div className={formStyles.timeColumn}>
							<TimePicker
								label='Выберите время'
								name='time'
								value={time}
								onChange={setTime}
								hint='Шаг 15 минут'
							/>
						</div>

						<div className={formStyles.durationColumn}>
							<span className={formStyles.columnLabel}>
								Выберите длительность курса
							</span>
							<p className={formStyles.columnHint}>От 1 до 12 месяцев</p>
							<div className={formStyles.durationList}>
								{DURATION_OPTIONS.map(months => {
									const isActive = durationMonths === months

									return (
										<button
											key={months}
											type='button'
											className={[
												formStyles.durationButton,
												isActive ? formStyles.durationActive : '',
											]
												.filter(Boolean)
												.join(' ')}
											aria-pressed={isActive}
											onClick={() =>
												setDurationMonths(prev =>
													prev === months ? null : months,
												)
											}
										>
											{formatDurationLabel(months)}
										</button>
									)
								})}
							</div>
						</div>
					</div>

					<Select
						label='Ментор'
						name='mentor'
						placeholder='Выберите ментора'
						value={mentorId}
						onChange={setMentorId}
						options={[]}
						hint='Пока список менторов пуст'
					/>
					<Select
						label='Саппорт'
						name='support'
						placeholder='Выберите саппорта'
						value={supportId}
						onChange={setSupportId}
						options={[]}
						hint='Пока список саппортов пуст'
					/>

					{formError ? <p className={styles.formError}>{formError}</p> : null}
				</div>
			) : (
				<div className={styles.infoCard}>
					<h1>{group.name}</h1>
					<div className={styles.codeRow}>
						<div>
							<p className={styles.codeLabel}>Код группы</p>
							<p className={styles.codeValue}>{group.code}</p>
						</div>
						<Button variant='secondary' type='button' onClick={handleCopyCode}>
							{codeCopied ? 'Скопировано' : 'Копировать'}
						</Button>
					</div>
					<p>Статус: {getStatusLabel(group.status)}</p>
					<p>
						Даты: {formatDisplayDate(group.dates.start)} —{' '}
						{formatDisplayDate(group.dates.end)}
					</p>
					<p>
						Расписание: {group.schedule.days.join(', ')} · {group.schedule.time}
					</p>
					<p>Уроков за курс: {group.plannedLessonsCount}</p>
					<p>Ментор: {group.mentor.name}</p>
					<p>Саппорт: {group.support.name}</p>
					<div className={styles.progressWrap}>
						<ProgressBar value={courseProgress} label='Прогресс курса' />
					</div>
				</div>
			)}

			<div className={styles.studentsBlock}>
				<div className={styles.studentsHeader}>
					<h2 className={styles.studentsTitle}>Студенты</h2>
					<span className={styles.studentsCount}>{students.length}</span>
				</div>

				<ul className={styles.studentsList}>
					{students.map(student => (
						<li key={student.id}>
							{isEditing ? (
								<StudentCard student={student} groupName={group.name} />
							) : (
								<Link
									href={`/manager/students/${student.id}`}
									className={styles.cardLink}
								>
									<StudentCard student={student} groupName={group.name} />
								</Link>
							)}
						</li>
					))}
				</ul>
			</div>

			<div className={styles.actions}>
				{isEditing ? (
					<>
						<Button
							variant='secondary'
							onClick={handleCancelEdit}
							disabled={isSubmitting}
						>
							Отменить
						</Button>
						<Button onClick={handleSave} disabled={isSubmitting}>
							{isSubmitting ? 'Сохранение…' : 'Сохранить'}
						</Button>
					</>
				) : (
					<>
						<Button onClick={() => setIsEditing(true)}>Редактировать</Button>
						<DeleteButton
							onClick={() => {
								setDeleteError('')
								setIsDeleteOpen(true)
							}}
							disabled={isPending}
						/>
					</>
				)}
			</div>

			<Modal
				open={isDeleteOpen}
				onClose={() => {
					if (!isPending) setIsDeleteOpen(false)
				}}
				title='Удалить группу?'
			>
				<p className={styles.modalText}>
					Вы точно хотите удалить группу «{group.name}»? Это действие нельзя
					отменить.
				</p>
				{deleteError ? <p className={styles.formError}>{deleteError}</p> : null}
				<div className={styles.modalActions}>
					<Button
						variant='secondary'
						onClick={() => setIsDeleteOpen(false)}
						disabled={isPending}
					>
						Отмена
					</Button>
					<DeleteButton onClick={handleDelete} disabled={isPending}>
						{isPending ? 'Удаление…' : 'Удалить'}
					</DeleteButton>
				</div>
			</Modal>
		</section>
	)
}
