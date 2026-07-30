'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, useTransition } from 'react'
import {
	EmployeesDirectoryTable,
	EmployeesTable,
	filterEmployeeDirectoryBySection,
	filterEmployeeDirectoryRows,
	type EmployeeDirectoryRow,
	type EmployeeFilterSection,
	type EmployeePair,
} from '@/entities/employee'
import type { LeaveReasonFull } from '@/entities/leave-reason'
import type { PositionFull } from '@/entities/position'
import { Button } from '@/shared/ui/Button'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { SearchField } from '@/shared/ui/SearchField'
import { Select } from '@/shared/ui/Select'
import { Textarea } from '@/shared/ui/Textarea'
import { createEmployeeAction } from './createEmployeeAction'
import { dismissEmployeeAction } from './dismissEmployeeAction'
import { updateEmployeeAction } from './updateEmployeeAction'
import formStyles from './CreateEmployeePanel.module.scss'
import styles from './page.module.scss'

const NEW_POSITION = '__new__'
const NEW_REASON = '__new__'

const SECTION_OPTIONS = [
	{ value: 'all', label: 'Все' },
	{ value: 'mentor-support', label: 'Ментор / саппорт' },
	{ value: 'managers', label: 'Менеджеры' },
	{ value: 'other', label: 'Разные' },
]

const FILTERS = [
	{ key: 'all', label: 'Все' },
	{ key: 'mentor-support', label: 'Ментор / саппорт' },
	{ key: 'managers', label: 'Менеджеры' },
	{ key: 'other', label: 'Разные' },
] as const

type FilterKey = (typeof FILTERS)[number]['key']

const emptyForm = {
	fullName: '',
	phone: '',
	positionId: 'pos-mentor',
	newPositionName: '',
	login: '',
	password: '111111',
	salary: '',
	filterSection: 'all',
}

type DirectorEmployeesBoardProps = {
	directoryRows: EmployeeDirectoryRow[]
	pairs: EmployeePair[]
	positions: PositionFull[]
	leaveReasons: LeaveReasonFull[]
	groupBasePath: string
}

function filterPairs(pairs: EmployeePair[], query: string): EmployeePair[] {
	const normalized = query.trim().toLowerCase()
	if (!normalized) return pairs

	return pairs.filter(pair => {
		const haystack = [
			pair.mentor.fullName,
			pair.mentor.phone,
			pair.support.fullName,
			pair.support.phone,
			pair.mentor.groupName,
		]
			.join(' ')
			.toLowerCase()

		return haystack.includes(normalized)
	})
}

export function DirectorEmployeesBoard({
	directoryRows,
	pairs,
	positions,
	leaveReasons,
	groupBasePath,
}: DirectorEmployeesBoardProps) {
	const router = useRouter()
	const [filter, setFilter] = useState<FilterKey>('all')
	const [open, setOpen] = useState(false)
	const [editingId, setEditingId] = useState<string | null>(null)
	const [query, setQuery] = useState('')
	const [form, setForm] = useState(emptyForm)
	const [error, setError] = useState('')
	const [isPending, startTransition] = useTransition()
	const [dismissId, setDismissId] = useState<string | null>(null)
	const [dismissReasonId, setDismissReasonId] = useState('')
	const [dismissNewReasonLabel, setDismissNewReasonLabel] = useState('')
	const [dismissComment, setDismissComment] = useState('')
	const [dismissError, setDismissError] = useState('')
	const isDismissNewReason = dismissReasonId === NEW_REASON
	const [flashDismissReason, setFlashDismissReason] = useState(false)
	const newDismissReasonRef = useRef<HTMLDivElement>(null)
	const [showSuccess, setShowSuccess] = useState(false)
	const [successText, setSuccessText] = useState('Сотрудник создан')

	const isEditing = Boolean(editingId)

	useEffect(() => {
		if (!showSuccess) return
		const timer = window.setTimeout(() => setShowSuccess(false), 2800)
		return () => window.clearTimeout(timer)
	}, [showSuccess])

	const dismissEmployeeName = useMemo(() => {
		if (!dismissId) return ''
		return (
			directoryRows.find(row => row.id === dismissId)?.fullName ?? ''
		)
	}, [directoryRows, dismissId])

	const reasonOptions = useMemo(
		() => [
			...leaveReasons.map(reason => ({ value: reason.id, label: reason.label })),
			{ value: NEW_REASON, label: 'Создать новую причину' },
		],
		[leaveReasons],
	)

	useEffect(() => {
		if (!isDismissNewReason) return

		const frame = window.requestAnimationFrame(() => {
			newDismissReasonRef.current?.scrollIntoView({
				behavior: 'smooth',
				block: 'nearest',
			})
			newDismissReasonRef.current?.querySelector('input')?.focus()
		})
		const timer = window.setTimeout(() => setFlashDismissReason(false), 2000)

		return () => {
			window.cancelAnimationFrame(frame)
			window.clearTimeout(timer)
		}
	}, [isDismissNewReason])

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
	const [flashNewPosition, setFlashNewPosition] = useState(false)
	const newPositionRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		if (!isNewPosition) {
			setFlashNewPosition(false)
			return
		}

		setFlashNewPosition(true)
		const frame = window.requestAnimationFrame(() => {
			newPositionRef.current?.scrollIntoView({
				behavior: 'smooth',
				block: 'nearest',
			})
			const input = newPositionRef.current?.querySelector('input')
			input?.focus()
		})
		const timer = window.setTimeout(() => setFlashNewPosition(false), 2000)

		return () => {
			window.cancelAnimationFrame(frame)
			window.clearTimeout(timer)
		}
	}, [isNewPosition])

	const selectedPosition = useMemo(
		() => positions.find(position => position.id === form.positionId) ?? null,
		[positions, form.positionId],
	)

	const needsCredentials =
		!isNewPosition &&
		(selectedPosition?.systemRole === 'mentor' ||
			selectedPosition?.systemRole === 'support' ||
			selectedPosition?.systemRole === 'manager')

	const filteredDirectory = useMemo(
		() => filterEmployeeDirectoryRows(directoryRows, query),
		[directoryRows, query],
	)

	const filteredManagers = useMemo(
		() =>
			filterEmployeeDirectoryRows(
				filterEmployeeDirectoryBySection(directoryRows, 'managers'),
				query,
			),
		[directoryRows, query],
	)

	const filteredOther = useMemo(
		() =>
			filterEmployeeDirectoryRows(
				filterEmployeeDirectoryBySection(directoryRows, 'other'),
				query,
			),
		[directoryRows, query],
	)

	const filteredPairs = useMemo(() => filterPairs(pairs, query), [pairs, query])

	const reset = () => {
		setForm(emptyForm)
		setError('')
		setEditingId(null)
	}

	const close = () => {
		setOpen(false)
		reset()
	}

	const handleCreateOpen = () => {
		setEditingId(null)
		setForm(emptyForm)
		setError('')
		setShowSuccess(false)
		setOpen(true)
	}

	const handleEditOpen = (employeeId: string) => {
		const row = directoryRows.find(item => item.id === employeeId)
		if (!row) return

		setEditingId(employeeId)
		setForm({
			fullName: row.fullName,
			phone: row.phone,
			positionId: row.positionId,
			newPositionName: '',
			login: row.login,
			password: '',
			salary: row.salary != null ? String(row.salary) : '',
			filterSection: row.filterSection,
		})
		setError('')
		setShowSuccess(false)
		setOpen(true)
	}

	const handleSave = () => {
		setError('')
		startTransition(async () => {
			const payload = {
				fullName: form.fullName,
				phone: form.phone,
				positionId: form.positionId,
				newPositionName: isNewPosition ? form.newPositionName : undefined,
				login: needsCredentials ? form.login : '',
				password: needsCredentials ? form.password : '',
				salary: form.salary,
				filterSection: form.filterSection as EmployeeFilterSection,
			}

			const result = editingId
				? await updateEmployeeAction({
						employeeId: editingId,
						...payload,
					})
				: await createEmployeeAction(payload)

			if (!result.ok) {
				setError(result.error)
				return
			}

			setSuccessText(
				editingId ? 'Изменения сохранены' : 'Сотрудник создан',
			)
			close()
			setShowSuccess(true)
			router.refresh()
		})
	}

	const handleDismissOpen = (employeeId: string) => {
		setDismissId(employeeId)
		setDismissReasonId('')
		setDismissNewReasonLabel('')
		setDismissComment('')
		setDismissError('')
		setError('')
	}

	const handleDismissClose = () => {
		if (isPending) return
		setDismissId(null)
		setDismissReasonId('')
		setDismissNewReasonLabel('')
		setDismissComment('')
		setDismissError('')
	}

	const handleDismissConfirm = () => {
		if (!dismissId) return
		if (!dismissReasonId) {
			setDismissError('Выберите причину')
			return
		}
		if (isDismissNewReason && !dismissNewReasonLabel.trim()) {
			setDismissError('Укажите новую причину')
			return
		}

		setDismissError('')
		startTransition(async () => {
			const result = await dismissEmployeeAction({
				employeeId: dismissId,
				reasonId: dismissReasonId,
				newReasonLabel: isDismissNewReason ? dismissNewReasonLabel : undefined,
				comment: dismissComment,
			})
			if (!result.ok) {
				setDismissError(result.error)
				return
			}
			setDismissId(null)
			setDismissReasonId('')
			setDismissNewReasonLabel('')
			setDismissComment('')
			setSuccessText('Сотрудник уволен, причина сохранена')
			setShowSuccess(true)
			router.refresh()
		})
	}

	return (
		<>
			<header className={styles.header}>
				<h1 className={styles.title}>Сотрудники</h1>
				<div className={styles.search}>
					<SearchField
						className={styles.searchField}
						value={query}
						onChange={setQuery}
						placeholder='Имя, должность, телефон'
						aria-label='Поиск сотрудников'
					/>
				</div>
				<Button
					type='button'
					className={styles.createButton}
					onClick={handleCreateOpen}
					disabled={isPending}
				>
					Создать сотрудника
				</Button>
			</header>

			{showSuccess ? (
				<div className={styles.successBanner} role='status' aria-live='polite'>
					<span className={styles.successMark} aria-hidden>
						✓
					</span>
					<span>{successText}</span>
				</div>
			) : null}

			{open ? (
				<section
					className={formStyles.panel}
					aria-label={isEditing ? 'Редактирование сотрудника' : 'Новый сотрудник'}
				>
					<div className={formStyles.grid}>
						<Input
							label='Имя'
							name='fullName'
							value={form.fullName}
							onChange={event =>
								setForm(current => ({
									...current,
									fullName: event.target.value,
								}))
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
								setForm(current => ({
									...current,
									phone: event.target.value,
								}))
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
							<div
								ref={newPositionRef}
								className={[
									formStyles.newPositionField,
									flashNewPosition ? formStyles.newPositionFlash : '',
								]
									.filter(Boolean)
									.join(' ')}
							>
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
							</div>
						) : null}
						<Select
							label='Раздел'
							name='filterSection'
							value={form.filterSection}
							onChange={value =>
								setForm(current => ({ ...current, filterSection: value }))
							}
							options={SECTION_OPTIONS}
							disabled={isPending}
						/>
						{needsCredentials ? (
							<>
								<Input
									label='Логин'
									name='login'
									value={form.login}
									onChange={event =>
										setForm(current => ({
											...current,
											login: event.target.value,
										}))
									}
									disabled={
										isPending || (isEditing && Boolean(form.login))
									}
									autoComplete='username'
								/>
								<Input
									label={isEditing ? 'Новый пароль' : 'Пароль'}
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
						<Input
							label='Оклад'
							name='salary'
							type='text'
							inputMode='numeric'
							value={form.salary}
							onChange={event =>
								setForm(current => ({
									...current,
									salary: event.target.value.replace(/\D/g, ''),
								}))
							}
							disabled={isPending}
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
			) : null}

			<div className={styles.filters} role='tablist' aria-label='Тип сотрудников'>
				{FILTERS.map(item => (
					<button
						key={item.key}
						type='button'
						role='tab'
						aria-selected={filter === item.key}
						className={[
							styles.filterTab,
							filter === item.key ? styles.filterTabActive : '',
						]
							.filter(Boolean)
							.join(' ')}
						onClick={() => setFilter(item.key)}
					>
						{item.label}
					</button>
				))}
			</div>

			{error && !open ? <p className={formStyles.error}>{error}</p> : null}

			{filter === 'all' ? (
				<EmployeesDirectoryTable
					rows={filteredDirectory}
					employeeBasePath='/director/employees'
					onEdit={handleEditOpen}
					onDismiss={handleDismissOpen}
					actionsDisabled={isPending}
				/>
			) : null}

			{filter === 'mentor-support' ? (
				<EmployeesTable
					pairs={filteredPairs}
					groupBasePath={groupBasePath}
					employeeBasePath='/director/employees'
				/>
			) : null}

			{filter === 'managers' ? (
				<EmployeesDirectoryTable
					rows={filteredManagers}
					employeeBasePath='/director/employees'
					onEdit={handleEditOpen}
					onDismiss={handleDismissOpen}
					actionsDisabled={isPending}
				/>
			) : null}

			{filter === 'other' ? (
				<EmployeesDirectoryTable
					rows={filteredOther}
					employeeBasePath='/director/employees'
					onEdit={handleEditOpen}
					onDismiss={handleDismissOpen}
					actionsDisabled={isPending}
				/>
			) : null}

			<Modal
				open={Boolean(dismissId)}
				onClose={handleDismissClose}
				title='Уволить сотрудника?'
			>
				{dismissEmployeeName ? (
					<p className={styles.modalText}>{dismissEmployeeName}</p>
				) : null}

				<h3 className={styles.modalSubtitle}>Укажите причину увольнения</h3>
				<Select
					options={reasonOptions}
					value={dismissReasonId}
					onChange={value => {
						setDismissReasonId(value)
						if (value === NEW_REASON) {
							setFlashDismissReason(true)
						} else {
							setDismissNewReasonLabel('')
						}
					}}
					disabled={isPending}
					placeholder='Выберите причину'
				/>
				{isDismissNewReason ? (
					<div
						ref={newDismissReasonRef}
						className={[
							formStyles.newPositionField,
							flashDismissReason ? formStyles.newPositionFlash : '',
						]
							.filter(Boolean)
							.join(' ')}
					>
						<Input
							label='Новая причина'
							value={dismissNewReasonLabel}
							onChange={event => setDismissNewReasonLabel(event.target.value)}
							disabled={isPending}
						/>
					</div>
				) : null}
				<Textarea
					label='Комментарий (необязательно)'
					value={dismissComment}
					onChange={event => setDismissComment(event.target.value)}
					disabled={isPending}
					rows={3}
				/>
				{dismissError ? (
					<p className={formStyles.error}>{dismissError}</p>
				) : null}
				<div className={styles.modalActions}>
					<Button
						variant='secondary'
						onClick={handleDismissClose}
						disabled={isPending}
					>
						Отмена
					</Button>
					<DeleteButton
						iconSize={13}
						onClick={handleDismissConfirm}
						disabled={isPending}
					>
						{isPending ? 'Увольнение…' : 'Уволить'}
					</DeleteButton>
				</div>
			</Modal>
		</>
	)
}
