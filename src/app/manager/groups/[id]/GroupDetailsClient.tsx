'use client'

/** Деталка группы менеджера: общий view + edit/архивирование. */

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState, useTransition } from 'react'
import type { ClassroomFull } from '@/entities/classroom'
import {
	findEmployeeOptionLabel,
	type EmployeeSelectOption,
} from '@/entities/employee'
import { LogExtraLessonButton } from '@/entities/employee-attendance'
import {
	GROUP_STATUS_OPTIONS,
	GroupDetailView,
	calcGroupEndDate,
	collectBlockedLessonStarts,
	collectGroupCreateBlockers,
	collectScheduleConflicts,
	formatLessonTimeRange,
	formatScheduleConflict,
	formatScheduleConflictDays,
	formatScheduleConflictTitle,
	getGroups,
	type GroupFull,
	type GroupMember,
	type GroupMonthLessonPoint,
	type GroupStatus,
	type GroupStudentRow,
	syncGroupStudentsPaymentsAction,
} from '@/entities/group'
import { archiveGroupAction } from './archiveGroupAction'
import { updateGroupAction } from './updateGroupAction'
import { type EnrollmentFormat, type StudentFull } from '@/entities/student'
import { GroupPriceEditButton } from '@/features/group-price'
import { BackLink } from '@/shared/ui/BackLink'
import { Button } from '@/shared/ui/Button'
import { DateField } from '@/shared/ui/DateField'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { Select } from '@/shared/ui/Select'
import { TimePicker } from '@/shared/ui/TimePicker'
import { pluralizeRu } from '@/shared/lib/pluralizeRu'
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

const DURATION_PRESET_OPTIONS = [
	...Array.from({ length: 12 }, (_, index) => {
		const months = index + 1
		return { value: String(months), label: `${months} мес` }
	}),
	{ value: 'custom', label: 'Выбрать свою длительность' },
]

const STATUS_OPTIONS = GROUP_STATUS_OPTIONS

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

function getMonthsBetween(start: string, end: string): number {
	const [startYear, startMonth] = start.split('-').map(Number)
	const [endYear, endMonth] = end.split('-').map(Number)

	if (!startYear || !startMonth || !endYear || !endMonth) return 1

	const months = (endYear - startYear) * 12 + (endMonth - startMonth)
	return Math.max(1, months || 1)
}

function normalizeTime(value: string): string {
	return value.split('-')[0]?.trim() || value
}

function durationSelectFromMonths(months: number): {
	select: string
	custom: string
} {
	if (months >= 1 && months <= 12) {
		return { select: String(months), custom: '' }
	}
	return { select: 'custom', custom: String(months) }
}

type GroupDetailsClientProps = {
	group: GroupFull
	allGroups: GroupFull[]
	students: StudentFull[]
	courseProgress: number
	conductedLessonsCount: number
	monthLabel: string
	monthPoints: GroupMonthLessonPoint[]
	studentRows: GroupStudentRow[]
	mentorOptions: EmployeeSelectOption[]
	supportOptions: EmployeeSelectOption[]
	classrooms: ClassroomFull[]
	/** false — кнопка архивирования скрыта (менеджер с ограниченным доступом) */
	canArchive?: boolean
	/** Ментор/саппорт этой группы на почасовой ставке — кандидаты на «Провели доп. урок» */
	extraLessonEmployees: Array<{ id: string; fullName: string }>
}

export function GroupDetailsClient({
	group: initialGroup,
	allGroups,
	students,
	courseProgress,
	conductedLessonsCount,
	monthLabel,
	monthPoints,
	studentRows,
	mentorOptions,
	supportOptions,
	classrooms,
	canArchive = true,
	extraLessonEmployees,
}: GroupDetailsClientProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [group, setGroup] = useState(initialGroup)
	const [isEditing, setIsEditing] = useState(false)
	const [isArchiveOpen, setIsArchiveOpen] = useState(false)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [formError, setFormError] = useState('')
	const [archiveError, setArchiveError] = useState('')
	const [name, setName] = useState(initialGroup.name)
	const [status, setStatus] = useState<GroupStatus>(initialGroup.status)
	const [startDate, setStartDate] = useState(initialGroup.dates.start)
	const [selectedDays, setSelectedDays] = useState<string[]>(
		initialGroup.schedule.days,
	)
	const [time, setTime] = useState(normalizeTime(initialGroup.schedule.time))
	const initialDuration = durationSelectFromMonths(
		getMonthsBetween(initialGroup.dates.start, initialGroup.dates.end),
	)
	const [durationSelect, setDurationSelect] = useState(initialDuration.select)
	const [customMonths, setCustomMonths] = useState(initialDuration.custom)
	const [mentorId, setMentorId] = useState(
		initialGroup.mentor.id === 'unassigned' ? '' : initialGroup.mentor.id,
	)
	const [supportId, setSupportId] = useState(
		initialGroup.support.id === 'unassigned' ? '' : initialGroup.support.id,
	)
	const [format, setFormat] = useState<EnrollmentFormat>(initialGroup.format)
	const [classroomId, setClassroomId] = useState(
		initialGroup.classroomId ?? '',
	)
	const [price, setPrice] = useState(String(initialGroup.price || ''))

	const handleFormatChange = (value: string) => {
		const nextFormat = value as EnrollmentFormat
		setFormat(nextFormat)
		if (nextFormat === 'online') setClassroomId('')
	}

	/** После router.refresh() сервер шлёт новый group — подхватываем в стейт. */
	useEffect(() => {
		setGroup(initialGroup)
		if (!isEditing) {
			setPrice(String(initialGroup.price || ''))
		}
	}, [initialGroup, isEditing])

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

	const classroomOptions = useMemo(
		() =>
			classrooms.map(room => ({
				value: room.id,
				label: room.name,
			})),
		[classrooms],
	)

	const classroomsById = useMemo(
		() => new Map(classrooms.map(room => [room.id, room.name])),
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
			groups: allGroups,
			name,
			classroomId: format === 'online' ? null : classroomId,
			mentorId: mentorId || 'unassigned',
			supportId: supportId || 'unassigned',
			schedule: { days: selectedDays, time: lessonTime },
			excludeGroupId: group.id,
		})
	}, [
		formComplete,
		allGroups,
		name,
		classroomId,
		format,
		mentorId,
		supportId,
		selectedDays,
		lessonTime,
		group.id,
	])

	const nameError = blockers.find(item => item.type === 'name')?.message
	const mentorError = blockers.find(item => item.type === 'mentor')?.message
	const supportError = blockers.find(item => item.type === 'support')?.message
	const classroomError = blockers.find(
		item => item.type === 'classroom',
	)?.message

	const blockedStarts = useMemo(
		() =>
			collectBlockedLessonStarts({
				groups: allGroups,
				days: selectedDays,
				classroomId: format === 'online' ? null : classroomId || null,
				mentorId: mentorId || 'unassigned',
				supportId: supportId || 'unassigned',
				excludeGroupId: group.id,
				minHour: 8,
				maxHour: 21,
				minuteStep: 15,
			}),
		[
			allGroups,
			selectedDays,
			classroomId,
			format,
			mentorId,
			supportId,
			group.id,
		],
	)

	/**
	 * По каждому ещё не выбранному дню — проверяем конфликт (аудитория/ментор/саппорт),
	 * если бы урок в этот день шёл в текущее время. Подсказка до сохранения, финальный
	 * гейт всё равно blockers/formComplete выше.
	 */
	const dayConflicts = useMemo(() => {
		const map = new Map<string, ReturnType<typeof collectScheduleConflicts>>()
		if (!lessonTime) return map

		for (const option of WEEKDAY_OPTIONS) {
			if (selectedDays.includes(option.value)) continue
			const conflicts = collectScheduleConflicts(allGroups, {
				classroomId: format === 'online' ? null : classroomId || null,
				mentorId: mentorId || 'unassigned',
				supportId: supportId || 'unassigned',
				schedule: { days: [option.value], time: lessonTime },
				excludeGroupId: group.id,
			})
			if (conflicts.length > 0) map.set(option.value, conflicts)
		}

		return map
	}, [
		allGroups,
		selectedDays,
		classroomId,
		format,
		mentorId,
		supportId,
		lessonTime,
		group.id,
	])

	const [dayWarning, setDayWarning] = useState<string | null>(null)

	const fillFromGroup = (source: GroupFull = group) => {
		const duration = durationSelectFromMonths(
			getMonthsBetween(source.dates.start, source.dates.end),
		)
		setName(source.name)
		setStatus(source.status)
		setStartDate(source.dates.start)
		setSelectedDays(source.schedule.days)
		setTime(normalizeTime(source.schedule.time))
		setDurationSelect(duration.select)
		setCustomMonths(duration.custom)
		setMentorId(source.mentor.id === 'unassigned' ? '' : source.mentor.id)
		setSupportId(source.support.id === 'unassigned' ? '' : source.support.id)
		setFormat(source.format)
		setClassroomId(source.classroomId ?? '')
		setPrice(String(source.price || ''))
		setFormError('')
	}

	const handleCancelEdit = () => {
		fillFromGroup(group)
		setIsEditing(false)
	}

	const handleSave = async () => {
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
				excludeGroupId: group.id,
			})
			if (latestBlockers.length > 0) {
				setFormError(latestBlockers[0]?.message ?? 'Есть конфликты')
				setIsSubmitting(false)
				return
			}

			const updated = await updateGroupAction(group.id, {
				name: name.trim(),
				status,
				dates: {
					start: startDate,
					end: endDate,
				},
				schedule,
				mentor: resolveMember(mentorId, mentorOptions),
				support: resolveMember(supportId, supportOptions),
				classroomId: effectiveClassroomId,
				format,
				price: priceValue,
			})

			if (!updated) {
				setFormError('Группа не найдена')
				return
			}

			setGroup(updated)
			fillFromGroup(updated)
			setIsEditing(false)
			await syncGroupStudentsPaymentsAction(updated.id)
			router.refresh()
		} catch {
			setFormError('Не удалось сохранить группу')
		} finally {
			setIsSubmitting(false)
		}
	}

	const handleArchive = () => {
		setArchiveError('')
		startTransition(async () => {
			const result = await archiveGroupAction(group.id)

			if (!result.ok) {
				setArchiveError(result.error)
				return
			}

			setIsArchiveOpen(false)
			router.push('/manager/groups')
			router.refresh()
		})
	}

	const toggleDay = (day: string) => {
		const isAdding = !selectedDays.includes(day)
		const conflicts = dayConflicts.get(day)

		if (isAdding && conflicts && conflicts.length > 0) {
			setDayWarning(formatScheduleConflict(conflicts[0]))
		} else {
			setDayWarning(null)
		}

		setSelectedDays(prev =>
			prev.includes(day) ? prev.filter(item => item !== day) : [...prev, day],
		)
	}

	const classroomName = group.classroomId
		? (classroomsById.get(group.classroomId) ?? null)
		: null

	if (!isEditing) {
		return (
			<>
				<GroupDetailView
					group={group}
					classroomName={classroomName}
					studentsCount={students.length}
					courseProgress={courseProgress}
					conductedLessonsCount={conductedLessonsCount}
					backHref='/manager/groups'
					studentsBasePath='/manager/students'
					monthLabel={monthLabel}
					monthPoints={monthPoints}
					studentRows={studentRows}
					headerActions={
						<div className={styles.headerActions}>
							<LogExtraLessonButton
								employees={extraLessonEmployees}
								students={students.map(student => ({
									id: student.id,
									fullName: student.fullName,
								}))}
							/>
							<Button onClick={() => setIsEditing(true)}>Редактировать</Button>
							{canArchive && group.status !== 'archived' ? (
								<DeleteButton
									onClick={() => {
										setArchiveError('')
										setIsArchiveOpen(true)
									}}
									disabled={isPending}
								>
									Архивировать
								</DeleteButton>
							) : null}
						</div>
					}
					priceActions={
						<GroupPriceEditButton
							key={group.price}
							groupId={group.id}
							price={group.price}
							onSaved={nextPrice => {
								setGroup(prev => ({ ...prev, price: nextPrice }))
								setPrice(String(nextPrice))
							}}
						/>
					}
				/>

				<Modal
					open={isArchiveOpen}
					onClose={() => {
						if (!isPending) setIsArchiveOpen(false)
					}}
					title='Архивировать группу?'
				>
					<p className={styles.modalText}>
						В группе «{group.name}» {students.length}{' '}
						{pluralizeRu(students.length, 'студент', 'студента', 'студентов')} и{' '}
						{conductedLessonsCount}{' '}
						{pluralizeRu(conductedLessonsCount, 'урок', 'урока', 'уроков')} с
						историей посещаемости и ДЗ. Группа уйдёт в архив — вся история
						останется доступной, но группа перестанет быть активной: новые
						уроки и ДЗ в ней вести нельзя, аудитория освобождается для других
						групп. Это не удаление, данные никуда не денутся.
					</p>
					{archiveError ? (
						<p className={styles.formError}>{archiveError}</p>
					) : null}
					<div className={styles.modalActions}>
						<Button
							variant='secondary'
							onClick={() => setIsArchiveOpen(false)}
							disabled={isPending}
						>
							Отмена
						</Button>
						<DeleteButton onClick={handleArchive} disabled={isPending}>
							{isPending ? 'Архивирование…' : 'Архивировать'}
						</DeleteButton>
					</div>
				</Modal>
			</>
		)
	}

	return (
		<section className={styles.section}>
			<BackLink href='/manager/groups'>К списку групп</BackLink>

			<div className={`${formStyles.createForm} ${formStyles.editForm}`}>
				<div className={formStyles.formHeader}>
					<h2 className={formStyles.formTitle}>Редактирование группы</h2>
				</div>

				<section className={formStyles.formBlock}>
					<h3 className={formStyles.formBlockTitle}>Основное</h3>
					<div className={formStyles.basicsGrid}>
						<div className={formStyles.basicsGridWide}>
							<Input
								label='Название'
								name='name'
								value={name}
								onChange={event => setName(event.target.value)}
								error={nameError}
							/>
						</div>
						<Select
							label='Статус'
							name='status'
							value={status}
							onChange={value => setStatus(value as GroupStatus)}
							options={STATUS_OPTIONS}
						/>
						<Select
							label='Ментор'
							name='mentor'
							placeholder='Выберите ментора'
							value={mentorId}
							onChange={setMentorId}
							options={mentorOptions}
							error={mentorError}
						/>
						<Select
							label='Саппорт'
							name='support'
							placeholder='Выберите саппорта'
							value={supportId}
							onChange={setSupportId}
							options={supportOptions}
							error={supportError}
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

				<section className={formStyles.formBlock}>
					<h3 className={formStyles.formBlockTitle}>Расписание</h3>

					<div className={formStyles.datesRow}>
						<div className={formStyles.dateField}>
							<DateField
								label='Дата начала'
								name='start'
								value={startDate}
								onChange={setStartDate}
							/>
						</div>
						<div className={formStyles.dateField}>
							<span className={formStyles.dateHeading}>Конец курса</span>
							<p className={formStyles.endDateValue}>
								{endDate ? formatDisplayDate(endDate) : '—'}
							</p>
						</div>
					</div>

					<div className={formStyles.scheduleControls}>
						<div className={formStyles.controlBlock}>
							<span className={formStyles.columnLabel}>Дни недели</span>
							<div className={formStyles.weekdaysList}>
								{WEEKDAY_OPTIONS.map(day => {
									const isActive = selectedDays.includes(day.value)
									const conflicts = dayConflicts.get(day.value)
									const hasConflict = !isActive && Boolean(conflicts?.length)
									return (
										<button
											key={day.value}
											type='button'
											className={[
												formStyles.weekdayButton,
												isActive ? formStyles.weekdayActive : '',
												hasConflict ? formStyles.weekdayConflict : '',
											]
												.filter(Boolean)
												.join(' ')}
											aria-pressed={isActive}
											title={
												hasConflict && conflicts
													? formatScheduleConflict(conflicts[0])
													: undefined
											}
											onClick={() => toggleDay(day.value)}
										>
											{day.label}
										</button>
									)
								})}
							</div>
							{dayWarning ? (
								<p className={formStyles.dayWarning}>{dayWarning}</p>
							) : null}
						</div>

						<div className={formStyles.controlBlock}>
							<div
								className={[
									formStyles.durationRow,
									durationSelect === 'custom'
										? formStyles.durationRowSplit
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
											setCustomMonths(event.target.value.replace(/\D/g, ''))
										}
									/>
								) : null}
							</div>
						</div>

						<div className={formStyles.timeColumn}>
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
							formStyles.reasonsBlock,
							blockers.length > 0
								? formStyles.reasonsBlockBusy
								: formStyles.reasonsBlockOk,
						].join(' ')}
						aria-live='polite'
					>
						<h3 className={formStyles.reasonsTitle}>
							{blockers.length > 0 ? 'Нельзя сохранить' : 'Можно сохранить'}
						</h3>
						{blockers.length > 0 ? (
							<ul className={formStyles.reasonsList}>
								{blockers.map((item, index) => (
									<li key={`${item.type}-${index}`}>{item.message}</li>
								))}
							</ul>
						) : (
							<p className={formStyles.reasonsOk}>
								Конфликтов по названию, аудитории, ментору и саппорту нет
							</p>
						)}
					</section>
				) : null}

				{formError ? <p className={styles.formError}>{formError}</p> : null}

				<div className={formStyles.formActions}>
					<Button
						variant='secondary'
						onClick={handleCancelEdit}
						disabled={isSubmitting}
					>
						Отменить
					</Button>
					<Button
						onClick={handleSave}
						disabled={
							isSubmitting || !formComplete || blockers.length > 0
						}
					>
						{isSubmitting ? 'Сохранение…' : 'Сохранить'}
					</Button>
				</div>
			</div>
		</section>
	)
}
