'use client'

/** Клиентская страница списка групп и формы создания. */

import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { ClassroomFull } from '@/entities/classroom'
import {
	findEmployeeOptionLabel,
	type EmployeeSelectOption,
} from '@/entities/employee'
	import {
	calcGroupEndDate,
	collectBlockedLessonStarts,
	collectGroupCreateBlockers,
	formatLessonTimeRange,
	formatScheduleConflictDays,
	formatScheduleConflictTitle,
	getGroups,
	type GroupFull,
	type GroupMember,
	GroupCard,
	sortGroupsArchivedLast,
} from '@/entities/group'
import { createGroupAction } from './createGroupAction'
import { calcPlannedLessonsCount } from '@/entities/lesson'
import type { EnrollmentFormat } from '@/entities/student'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { PlusIcon } from '@/shared/ui/icons'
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

const DURATION_PRESET_OPTIONS = [
	...Array.from({ length: 12 }, (_, index) => {
		const months = index + 1
		return { value: String(months), label: `${months} мес` }
	}),
	{ value: 'custom', label: 'Выбрать свою длительность' },
]

const FORMAT_OPTIONS = [
	{ value: 'offline', label: 'Оффлайн' },
	{ value: 'online', label: 'Онлайн' },
]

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
	classrooms: ClassroomFull[]
}

export function GroupsPageClient({
	initialGroups,
	mentorOptions,
	supportOptions,
	classrooms,
}: GroupsPageClientProps) {
	const [groups, setGroups] = useState(initialGroups)
	const displayGroups = useMemo(() => sortGroupsArchivedLast(groups), [groups])
	const [isCreating, setIsCreating] = useState(false)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [formError, setFormError] = useState('')
	const [name, setName] = useState('')
	const [startDate, setStartDate] = useState('')
	const [selectedDays, setSelectedDays] = useState<string[]>([])
	const [time, setTime] = useState('')
	const [durationSelect, setDurationSelect] = useState('')
	const [customMonths, setCustomMonths] = useState('')
	const [mentorId, setMentorId] = useState('')
	const [supportId, setSupportId] = useState('')
	const [format, setFormat] = useState<EnrollmentFormat>('offline')
	const [classroomId, setClassroomId] = useState('')
	const [price, setPrice] = useState('')

	const handleFormatChange = (value: string) => {
		const nextFormat = value as EnrollmentFormat
		setFormat(nextFormat)
		if (nextFormat === 'online') setClassroomId('')
	}

	const durationMonths = useMemo(() => {
		if (durationSelect === 'custom') {
			const value = Number(customMonths)
			return Number.isFinite(value) && value >= 1 ? Math.floor(value) : null
		}
		if (!durationSelect) return null
		const value = Number(durationSelect)
		return Number.isFinite(value) && value >= 1 ? value : null
	}, [durationSelect, customMonths])

	const endDate =
		startDate && durationMonths
			? calcGroupEndDate(startDate, durationMonths)
			: ''

	const lessonTime = time ? formatLessonTimeRange(time) : ''

	const classroomsById = useMemo(
		() => new Map(classrooms.map(room => [room.id, room.name])),
		[classrooms],
	)

	const classroomOptions = useMemo(
		() =>
			classrooms.map(room => ({
				value: room.id,
				label: room.name,
			})),
		[classrooms],
	)

	const formComplete = Boolean(
		name.trim() &&
			startDate &&
			durationMonths &&
			selectedDays.length > 0 &&
			time &&
			(format === 'online' || classroomId) &&
			price.trim(),
	)

	const blockers = useMemo(() => {
		if (!formComplete) return []
		return collectGroupCreateBlockers({
			groups,
			name,
			classroomId: format === 'online' ? null : classroomId,
			mentorId: mentorId || 'unassigned',
			supportId: supportId || 'unassigned',
			schedule: { days: selectedDays, time: lessonTime },
		})
	}, [
		formComplete,
		groups,
		name,
		classroomId,
		format,
		mentorId,
		supportId,
		selectedDays,
		lessonTime,
	])

	const nameError =
		name.trim() &&
		collectGroupCreateBlockers({
			groups,
			name,
			classroomId: null,
			mentorId: 'unassigned',
			supportId: 'unassigned',
			schedule: { days: [], time: '' },
		}).some(item => item.type === 'name')
			? 'Группа с таким названием уже есть'
			: undefined

	const mentorError = blockers.find(item => item.type === 'mentor')?.message
	const supportError = blockers.find(item => item.type === 'support')?.message
	const classroomError = blockers
		.find(item => item.type === 'classroom')
		?.message

	const blockedStarts = useMemo(
		() =>
			collectBlockedLessonStarts({
				groups,
				days: selectedDays,
				classroomId: format === 'online' ? null : classroomId || null,
				mentorId: mentorId || 'unassigned',
				supportId: supportId || 'unassigned',
				minHour: 8,
				maxHour: 21,
				minuteStep: 15,
			}),
		[groups, selectedDays, classroomId, format, mentorId, supportId],
	)

	const resetForm = () => {
		setIsCreating(false)
		setFormError('')
		setName('')
		setStartDate('')
		setSelectedDays([])
		setTime('')
		setDurationSelect('')
		setCustomMonths('')
		setMentorId('')
		setSupportId('')
		setFormat('offline')
		setClassroomId('')
		setPrice('')
	}

	const toggleDay = (day: string) => {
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
			setFormError('Укажите дату начала и длительность курса')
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

		if (format === 'offline' && !classroomId) {
			setFormError('Выберите аудиторию')
			return
		}

		const priceDigits = price.trim().replace(/\D/g, '')
		const priceValue = Number(priceDigits)
		if (!priceDigits || !Number.isFinite(priceValue) || priceValue <= 0) {
			setFormError('Укажите оплату в месяц')
			return
		}

		const schedule = {
			days: selectedDays,
			time: formatLessonTimeRange(time),
		}
		const effectiveClassroomId = format === 'online' ? null : classroomId

		const currentBlockers = collectGroupCreateBlockers({
			groups,
			name,
			classroomId: effectiveClassroomId,
			mentorId: mentorId || 'unassigned',
			supportId: supportId || 'unassigned',
			schedule,
		})
		if (currentBlockers.length > 0) {
			setFormError(currentBlockers[0]?.message ?? 'Есть конфликты')
			return
		}

		setIsSubmitting(true)

		try {
			const latestGroups = await getGroups()
			const latestBlockers = collectGroupCreateBlockers({
				groups: latestGroups,
				name,
				classroomId: effectiveClassroomId,
				mentorId: mentorId || 'unassigned',
				supportId: supportId || 'unassigned',
				schedule,
			})
			if (latestBlockers.length > 0) {
				setFormError(latestBlockers[0]?.message ?? 'Есть конфликты')
				setIsSubmitting(false)
				return
			}

			const group = await createGroupAction({
				name: name.trim(),
				dates: {
					start: startDate,
					end: endDate,
				},
				status: 'planned',
				mentor: resolveMember(mentorId, mentorOptions),
				support: resolveMember(supportId, supportOptions),
				students: [],
				schedule,
				classroomId: effectiveClassroomId,
				format,
				price: priceValue,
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
			time: lessonTime || '—:—',
		},
		plannedLessonsCount:
			startDate && endDate && selectedDays.length > 0
				? calcPlannedLessonsCount(startDate, endDate, selectedDays)
				: 0,
		classroomId: format === 'online' ? null : classroomId || null,
		format,
		price: Number(price.replace(/\D/g, '')) || 0,
	}

	const checklist = [
		{ id: 'name', label: 'Название', done: Boolean(name.trim()) },
		...(format === 'offline'
			? [{ id: 'classroom', label: 'Аудитория', done: Boolean(classroomId) }]
			: []),
		{ id: 'price', label: 'Оплата / мес', done: Boolean(price.trim()) },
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
						<Button onClick={() => setIsCreating(true)}>
							Создать группу
							<PlusIcon size={16} />
						</Button>
					</div>
				) : null}
			</div>

			{isCreating ? (
				<div className={styles.createShell}>
					<div className={styles.createForm}>
						<div className={styles.formHeader}>
							<h2 className={styles.formTitle}>Новая группа</h2>
						</div>

						<section className={styles.formBlock}>
							<h3 className={styles.formBlockTitle}>Основное</h3>
							<div className={styles.basicsGrid}>
								<div className={styles.basicsGridWide}>
									<Input
										label='Название'
										name='name'
										placeholder='Frontend JS-01'
										value={name}
										onChange={event => setName(event.target.value)}
										error={nameError}
									/>
								</div>
								<Select
									label='Ментор'
									name='mentor'
									placeholder='Выберите ментора'
									value={mentorId}
									onChange={setMentorId}
									options={mentorOptions}
									error={mentorError}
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
									error={supportError}
									hint={
										supportOptions.length === 0
											? 'Пока список саппортов пуст'
											: undefined
									}
								/>
								<Select
									label='Формат обучения'
									name='format'
									value={format}
									onChange={handleFormatChange}
									options={FORMAT_OPTIONS}
								/>
								{format === 'offline' ? (
									<Select
										label='Аудитория'
										name='classroom'
										placeholder='Выберите аудиторию'
										value={classroomId}
										onChange={setClassroomId}
										options={classroomOptions}
										error={classroomError}
										hint={
											classrooms.length === 0
												? 'Сначала создайте аудиторию в настройках директора'
												: undefined
										}
									/>
								) : null}
								<Input
									label='Оплата в месяц'
									name='price'
									value={price}
									onChange={event =>
										setPrice(event.target.value.replace(/\D/g, ''))
									}
									inputMode='numeric'
									autoComplete='off'
								/>
							</div>
						</section>

						<section className={styles.formBlock}>
							<h3 className={styles.formBlockTitle}>Расписание</h3>

							<div className={styles.datesRow}>
								<div className={styles.dateField}>
									<DateField
										label='Дата начала'
										name='start'
										value={startDate}
										onChange={setStartDate}
									/>
								</div>
								<div className={styles.dateField}>
									<span className={styles.dateHeading}>Конец курса</span>
									<p className={styles.endDateValue}>
										{endDate ? formatDisplayDate(endDate) : '—'}
									</p>
								</div>
							</div>

							<div className={styles.scheduleControls}>
								<div className={styles.controlBlock}>
									<span className={styles.columnLabel}>Дни недели</span>
									<div className={styles.weekdaysList}>
										{WEEKDAY_OPTIONS.map(day => {
											const isActive = selectedDays.includes(day.value)
											return (
												<button
													key={day.value}
													type='button'
													className={[
														styles.weekdayButton,
														isActive ? styles.weekdayActive : '',
													]
														.filter(Boolean)
														.join(' ')}
													aria-pressed={isActive}
													onClick={() => toggleDay(day.value)}
												>
													{day.label}
												</button>
											)
										})}
									</div>
								</div>

								<div className={styles.controlBlock}>
									<div
										className={[
											styles.durationRow,
											durationSelect === 'custom'
												? styles.durationRowSplit
												: '',
										]
											.filter(Boolean)
											.join(' ')}
									>
										<Select
											label='Длительность курса'
											name='duration'
											placeholder='Выберите длительность'
											value={durationSelect}
											onChange={setDurationSelect}
											options={DURATION_PRESET_OPTIONS}
										/>
										{durationSelect === 'custom' ? (
											<Input
												label='Месяцев'
												name='customMonths'
												type='text'
												inputMode='numeric'
												placeholder='24'
												value={customMonths}
												onChange={event =>
													setCustomMonths(
														event.target.value.replace(/\D/g, ''),
													)
												}
											/>
										) : null}
									</div>
								</div>

								<div className={styles.timeColumn}>
									<TimePicker
										label='Время начала занятия'
										name='time'
										value={time}
										onChange={setTime}
										minHour={8}
										maxHour={21}
										rangeLabel={lessonTime || undefined}
										isStartBlocked={start =>
											blockedStarts.byStart.has(start)
										}
										blockedInfo={start => {
											const conflicts = blockedStarts.byStart.get(start)
											if (!conflicts?.length) return undefined
											return {
												items: conflicts.map(conflict => ({
													title: formatScheduleConflictTitle(conflict.type),
													groupName: conflict.groupName,
													busyTime: conflict.busyTime,
													classroomName: conflict.classroomId
														? classroomsById.get(conflict.classroomId)
														: undefined,
													days: formatScheduleConflictDays(conflict.days),
												})),
											}
										}}
									/>
								</div>
							</div>
						</section>

						{formComplete ? (
							<section
								className={[
									styles.reasonsBlock,
									blockers.length > 0
										? styles.reasonsBlockBusy
										: styles.reasonsBlockOk,
								].join(' ')}
								aria-live='polite'
							>
								<h3 className={styles.reasonsTitle}>
									{blockers.length > 0
										? 'Нельзя создать группу'
										: 'Можно создавать'}
								</h3>
								{blockers.length > 0 ? (
									<ul className={styles.reasonsList}>
										{blockers.map((item, index) => (
											<li key={`${item.type}-${index}`}>{item.message}</li>
										))}
									</ul>
								) : (
									<p className={styles.reasonsOk}>
										Конфликтов по названию, аудитории, ментору и саппорту нет
									</p>
								)}
							</section>
						) : null}

						{formError ? <p className={styles.formError}>{formError}</p> : null}

						<div className={styles.formActions}>
							<Button
								variant='secondary'
								onClick={resetForm}
								disabled={isSubmitting}
							>
								Отменить
							</Button>
							<Button
								onClick={handleCreate}
								disabled={
									isSubmitting ||
									!formComplete ||
									blockers.length > 0 ||
									Boolean(nameError)
								}
							>
								{isSubmitting ? (
									'Создание…'
								) : (
									<>
										Создать группу
										<PlusIcon size={16} />
									</>
								)}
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
								<GroupCard
									group={previewGroup}
									classroomName={
										classroomId
											? classroomsById.get(classroomId) ?? null
											: null
									}
								/>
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
					</aside>
				</div>
			) : (
				<>
					<div className={styles.sectionHead}>
						<h2 className={styles.sectionTitle}>Группы</h2>
						<span className={styles.sectionCount}>{groups.length}</span>
					</div>

					<div className={styles.list}>
						{displayGroups.map(group => (
							<Link
								key={group.id}
								href={`/manager/groups/${group.id}`}
								className={styles.cardLink}
							>
								<GroupCard
									group={group}
									classroomName={
										group.classroomId
											? classroomsById.get(group.classroomId) ?? null
											: null
									}
								/>
							</Link>
						))}
					</div>
				</>
			)}
		</section>
	)
}
