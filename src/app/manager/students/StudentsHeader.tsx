'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { createStudentAction } from '@/entities/student'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { SearchField } from '@/shared/ui/SearchField'
import { Select } from '@/shared/ui/Select'
import { buildStudentsHref } from './studentsSearch'
import styles from './page.module.scss'

type GroupOption = {
	id: string
	name: string
}

type StudentsHeaderProps = {
	totalCount: number
	rangeLabel: string
	groups: GroupOption[]
	searchQuery: string
}

export function StudentsHeader({
	totalCount,
	rangeLabel,
	groups,
	searchQuery,
}: StudentsHeaderProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [isCreating, setIsCreating] = useState(false)
	const [query, setQuery] = useState(searchQuery)
	const [fullName, setFullName] = useState('')
	const [login, setLogin] = useState('')
	const [phone, setPhone] = useState('')
	const [gmail, setGmail] = useState('')
	const [groupId, setGroupId] = useState('')
	const [parentName, setParentName] = useState('')
	const [parentPhone, setParentPhone] = useState('')

	useEffect(() => {
		setQuery(searchQuery)
	}, [searchQuery])

	useEffect(() => {
		const trimmed = query.trim()
		const current = searchQuery.trim()

		if (trimmed === current) return

		const timeoutId = window.setTimeout(() => {
			router.push(buildStudentsHref(trimmed))
		}, 250)

		return () => window.clearTimeout(timeoutId)
	}, [query, searchQuery, router])

	const groupOptions = groups.map(group => ({
		value: group.id,
		label: group.name,
	}))

	const resetForm = () => {
		setFullName('')
		setLogin('')
		setPhone('')
		setGmail('')
		setGroupId('')
		setParentName('')
		setParentPhone('')
	}

	const handleCancel = () => {
		resetForm()
		setIsCreating(false)
	}

	const handleCreate = () => {
		if (!fullName.trim() || !login.trim() || !groupId) {
			return
		}

		startTransition(async () => {
			await createStudentAction({
				fullName: fullName.trim(),
				login: login.trim(),
				phone: phone.trim(),
				gmail: gmail.trim(),
				parentContacts: {
					name: parentName.trim(),
					phone: parentPhone.trim(),
				},
				groupId,
				status: 'active',
			})

			resetForm()
			setIsCreating(false)
			router.refresh()
		})
	}

	return (
		<>
			<header className={styles.header}>
				<div className={styles.headerText}>
					<h1 className={styles.title}>Студенты</h1>
					<p className={styles.summary}>
						{rangeLabel} из {totalCount}
					</p>
				</div>

				<SearchField
					className={styles.search}
					aria-label='Поиск студентов'
					placeholder='Поиск по имени, логину, телефону…'
					value={query}
					onChange={setQuery}
				/>

				{!isCreating ? (
					<Button onClick={() => setIsCreating(true)}>Создать студента</Button>
				) : (
					<div className={styles.headerSpacer} aria-hidden />
				)}
			</header>

			{isCreating ? (
				<form
					className={styles.createForm}
					onSubmit={event => {
						event.preventDefault()
						handleCreate()
					}}
				>
					<div className={styles.formGrid}>
						<Input
							label='ФИО'
							value={fullName}
							onChange={event => setFullName(event.target.value)}
							placeholder='Нурлан Асанов'
							disabled={isPending}
							required
						/>
						<Input
							label='Логин'
							value={login}
							onChange={event => setLogin(event.target.value)}
							placeholder='nurlan.asanov'
							disabled={isPending}
							required
						/>
						<Input
							label='Телефон'
							value={phone}
							onChange={event => setPhone(event.target.value)}
							placeholder='+996700111001'
							disabled={isPending}
						/>
						<Input
							label='Gmail'
							type='email'
							value={gmail}
							onChange={event => setGmail(event.target.value)}
							placeholder='nurlan.asanov@gmail.com'
							disabled={isPending}
						/>
						<Select
							label='Группа'
							value={groupId}
							options={groupOptions}
							placeholder='Выберите группу'
							onChange={setGroupId}
							disabled={isPending}
						/>
						<div className={styles.formSpacer} aria-hidden />
						<Input
							label='Имя родителя'
							value={parentName}
							onChange={event => setParentName(event.target.value)}
							disabled={isPending}
						/>
						<Input
							label='Телефон родителя'
							value={parentPhone}
							onChange={event => setParentPhone(event.target.value)}
							disabled={isPending}
						/>
					</div>

					<div className={styles.formActions}>
						<Button
							variant='secondary'
							onClick={handleCancel}
							disabled={isPending}
						>
							Отменить
						</Button>
						<Button type='submit' disabled={isPending}>
							{isPending ? 'Создание…' : 'Создать'}
						</Button>
					</div>
				</form>
			) : null}
		</>
	)
}
