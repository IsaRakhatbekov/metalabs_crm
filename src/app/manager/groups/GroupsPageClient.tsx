'use client'

/** Клиентская страница списка групп и формы создания. */

import Link from 'next/link'
import { useState } from 'react'
import {
	findEmployeeOptionLabel,
	type EmployeeSelectOption,
} from '@/entities/employee'
import {
	calcGroupEndDate,
	createGroup,
	type GroupFull,
	type GroupMember,
	GroupCard,
} from '@/entities/group'
import { calcPlannedLessonsCount } from '@/entities/lesson'
import { Button } from '@/shared/ui/Button'
import { DatePicker } from '@/shared/ui/DatePicker'
import { Input } from '@/shared/ui/Input'
import { Select } from '@/shared/ui/Select'
import { TimePicker } from '@/shared/ui/TimePicker'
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

const UNASSIGNED_MEMBER: GroupMember = {
	id: 'unassigned',
	name: 'Не назначен',
}

function resolveMember(
	id: string,
	options: EmployeeSelectOption[],
): GroupMember {
	if (!id) return UNASSIGNED_MEMBER
	return {
		id,
		name: findEmployeeOptionLabel(options, id) ?? id,
	}
}

function formatDisplayDate(value: string): string {
	if (!value) return ''
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function formatDurationLabel(months: number): string {
	if (months === 1) return '1 мес'
	if (months >= 2 && months <= 4) return `${months} мес`
	return `${months} мес`
}

const DAY_LABEL: Record<string, string> = {
	mon: 'Пн',
	tue: 'Вт',
	wed: 'Ср',
	thu: 'Чт',
	fri: 'Пт',
	sat: 'Сб',
	sun: 'Вс',
}

type GroupsPageClientProps = {
	initialGroups: GroupFull[]
	mentorOptions: EmployeeSelectOption[]
	supportOptions: EmployeeSelectOption[]
}

export function GroupsPageClient({
	initialGroups,
	mentorOptions,
	supportOptions,
}: GroupsPageClientProps) {
	const [groups, setGroups] = useState(initialGroups)
	const [isCreating, setIsCreating] = useState(false)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [formError, setFormError] = useState('')
	const [name, setName] = useState('')
	const [startDate, setStartDate] = useState('')
	const [selectedDays, setSelectedDays] = useState<string[]>([])
	const [time, setTime] = useState('')
	const [durationMonths, setDurationMonths] = useState<number | null>(null)
	const [mentorId, setMentorId] = useState('')
	const [supportId, setSupportId] = useState('')
	const [hoveredDay, setHoveredDay] = useState<string | null>(null)

	const previewDays = hoveredDay ? WEEKDAY_PATTERNS[hoveredDay] : null
	const endDate =
		startDate && durationMonths
			? calcGroupEndDate(startDate, durationMonths)
			: ''

	const resetForm = () => {
		setIsCreating(false)
		setFormError('')
		setName('')
		setStartDate('')
		setSelectedDays([])
		setTime('')
		setDurationMonths(null)
		setMentorId('')
		setSupportId('')
		setHoveredDay(null)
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

	const handleCreate = async () => {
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
			const group = await createGroup({
				name: name.trim(),
				dates: {
					start: startDate,
					end: endDate,
				},
				status: 'planned',
				mentor: resolveMember(mentorId, mentorOptions),
				support: resolveMember(supportId, supportOptions),
				students: [],
				schedule: {
					days: selectedDays,
					time,
				},
			})

			setGroups(prev => [group, ...prev])
			resetForm()
		} catch {
			setFormError('Не удалось создать группу')
		} finally {
			setIsSubmitting(false)
		}
	}

	const previewGroup: GroupFull = {
		id: 'preview-group',
		name: name.trim() || 'Название группы',
		code: '••••••',
		dates: {
			start: startDate || '—',
			end: endDate || '—',
		},
		status: 'planned',
		mentor: resolveMember(mentorId, mentorOptions),
		support: resolveMember(supportId, supportOptions),
		students: [],
		schedule: {
			days: selectedDays,
			time: time || '—:—',
		},
		plannedLessonsCount:
			startDate && endDate && selectedDays.length > 0
				? calcPlannedLessonsCount(startDate, endDate, selectedDays)
				: 0,
	}

	const checklist = [
		{ id: 'name', label: 'Название', done: Boolean(name.trim()) },
		{ id: 'start', label: 'Дата начала', done: Boolean(startDate) },
		{ id: 'days', label: 'Дни недели', done: selectedDays.length > 0 },
		{ id: 'time', label: 'Время', done: Boolean(time) },
		{ id: 'duration', label: 'Длительность', done: Boolean(durationMonths) },
	]

	return (
		<section>
			<div className={styles.header}>
				<h1 className={styles.title}>Группы</h1>
				{!isCreating ? (
					<div className={styles.actions}>
						<Button onClick={() => setIsCreating(true)}>Создать группу</Button>
					</div>
				) : null}
			</div>

			{isCreating ? (
				<div className={styles.createShell}>
					<div className={styles.createForm}>
						<div className={styles.formHeader}>
							<h2 className={styles.formTitle}>Новая группа</h2>
							<p className={styles.formSubtitle}>
								Заполните данные слева — справа сразу видно, как будет выглядеть
								карточка
							</p>
						</div>

						<section className={styles.formSection}>
							<h3 className={styles.formSectionTitle}>Основное</h3>
							<div className={styles.basicsGrid}>
								<div className={styles.basicsGridWide}>
									<Input
										label='Название'
										name='name'
										placeholder='Frontend JS-01'
										value={name}
										onChange={event => setName(event.target.value)}
									/>
								</div>
								<Select
									label='Ментор'
									name='mentor'
									placeholder='Выберите ментора'
									value={mentorId}
									onChange={setMentorId}
									options={mentorOptions}
									hint={
										mentorOptions.length === 0
											? 'Пока список менторов пуст'
											: undefined
									}
								/>
								<Select
									label='Саппорт'
									name='support'
									placeholder='Выберите саппорта'
									value={supportId}
									onChange={setSupportId}
									options={supportOptions}
									hint={
										supportOptions.length === 0
											? 'Пока список саппортов пуст'
											: undefined
									}
								/>
							</div>
						</section>

						<section className={styles.formSection}>
							<h3 className={styles.formSectionTitle}>Расписание</h3>
							<div className={styles.scheduleLayout}>
								<div className={styles.calendarColumn}>
									<DatePicker
										label='Дата начала'
										name='start'
										value={startDate}
										onChange={setStartDate}
									/>
									{endDate ? (
										<p className={styles.endDate}>
											Окончание: <span>{formatDisplayDate(endDate)}</span>
										</p>
									) : null}
									<input type='hidden' name='end' value={endDate} readOnly />
								</div>

								<div className={styles.scheduleControls}>
									<div className={styles.controlBlock}>
										<span className={styles.columnLabel}>Дни недели</span>
										<p className={styles.columnHint}>
											Пн → Ср, Пт · Вт → Чт, Сб
										</p>
										<div className={styles.weekdaysList}>
											{WEEKDAY_OPTIONS.map(day => {
												const isActive = selectedDays.includes(day.value)
												const isPreview =
													previewDays?.includes(day.value) ?? false

												return (
													<button
														key={day.value}
														type='button'
														className={[
															styles.weekdayButton,
															isActive ? styles.weekdayActive : '',
															!isActive && isPreview
																? styles.weekdayPreview
																: '',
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

									<div className={styles.controlBlock}>
										<span className={styles.columnLabel}>
											Длительность курса
										</span>
										<p className={styles.columnHint}>От 1 до 12 месяцев</p>
										<div className={styles.durationList}>
											{DURATION_OPTIONS.map(months => {
												const isActive = durationMonths === months

												return (
													<button
														key={months}
														type='button'
														className={[
															styles.durationButton,
															isActive ? styles.durationActive : '',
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

									<div className={styles.timeColumn}>
										<TimePicker
											label='Время занятия'
											name='time'
											value={time}
											onChange={setTime}
											hint='Шаг 15 минут'
										/>
									</div>
								</div>
							</div>
						</section>

						{formError ? <p className={styles.formError}>{formError}</p> : null}

						<div className={styles.formActions}>
							<Button
								variant='secondary'
								onClick={resetForm}
								disabled={isSubmitting}
							>
								Отменить
							</Button>
							<Button onClick={handleCreate} disabled={isSubmitting}>
								{isSubmitting ? 'Создание…' : 'Создать группу'}
							</Button>
						</div>
					</div>

					<aside className={styles.aside}>
						<div className={styles.asideCard}>
							<h3 className={styles.asideTitle}>Превью карточки</h3>
							<p className={styles.asideText}>
								{selectedDays.length > 0
									? `Дни: ${selectedDays.map(day => DAY_LABEL[day] ?? day).join(', ')}`
									: 'Заполняйте форму — карточка обновится сразу'}
							</p>
							<div className={styles.previewWrap}>
								<GroupCard group={previewGroup} />
							</div>
						</div>

						<div className={styles.asideCard}>
							<h3 className={styles.asideTitle}>Что ещё заполнить</h3>
							<ul className={styles.checklist}>
								{checklist.map(item => (
									<li
										key={item.id}
										className={[
											styles.checkItem,
											item.done ? styles.checkItemDone : '',
										]
											.filter(Boolean)
											.join(' ')}
									>
										<span className={styles.checkDot} aria-hidden>
											✓
										</span>
										{item.label}
									</li>
								))}
							</ul>
						</div>

						<div className={styles.tipsCard}>
							<h3 className={styles.tipsTitle}>Подсказка</h3>
							<p className={styles.tipsText}>
								Наведите на Пн или Вт — подсветятся связанные дни недели для
								удобного выбора расписания.
							</p>
						</div>
					</aside>
				</div>
			) : (
				<>
					<div className={styles.sectionHead}>
						<h2 className={styles.sectionTitle}>Группы</h2>
						<span className={styles.sectionCount}>{groups.length}</span>
					</div>

					<div className={styles.list}>
						{groups.map(group => (
							<Link
								key={group.id}
								href={`/manager/groups/${group.id}`}
								className={styles.cardLink}
							>
								<GroupCard group={group} />
							</Link>
						))}
					</div>
				</>
			)}
		</section>
	)
}
