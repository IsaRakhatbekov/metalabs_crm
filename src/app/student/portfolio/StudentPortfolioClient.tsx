'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
	createPortfolioAction,
	deletePortfolioAction,
	PortfolioCard,
	updatePortfolioAction,
	type PortfolioFull,
	type PortfolioStatus,
} from '@/entities/portfolio'
import { Button } from '@/shared/ui/Button'
import { DeleteButton } from '@/shared/ui/DeleteButton'
import { PlusIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/Input'
import { Modal } from '@/shared/ui/Modal'
import { Textarea } from '@/shared/ui/Textarea'
import styles from './page.module.scss'

type StudentPortfolioClientProps = {
	studentId: string
	groupId: string
	studentName: string
	courseName?: string
	portfolios: PortfolioFull[]
}

type TabId = 'list' | 'create' | 'manage'

const TABS: { id: TabId; label: string }[] = [
	{ id: 'list', label: 'Портфолио' },
	{ id: 'create', label: 'Создать карточку' },
	{ id: 'manage', label: 'Редактировать / Удалить' },
]

const PREVIEW_PLACEHOLDER_SCREENSHOT =
	'https://picsum.photos/seed/metalabs-preview/800/500'

function emptyToNull(value: string): string | null {
	const trimmed = value.trim()
	return trimmed.length > 0 ? trimmed : null
}

export function StudentPortfolioClient({
	studentId,
	groupId,
	studentName,
	courseName,
	portfolios,
}: StudentPortfolioClientProps) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const [tab, setTab] = useState<TabId>('list')
	const [editingId, setEditingId] = useState<string | null>(null)
	const [deleteTarget, setDeleteTarget] = useState<PortfolioFull | null>(null)

	const [title, setTitle] = useState('')
	const [description, setDescription] = useState('')
	const [screenshotsText, setScreenshotsText] = useState('')
	const [projectLink, setProjectLink] = useState('')
	const [githubLink, setGithubLink] = useState('')
	const [linkedinLink, setLinkedinLink] = useState('')
	const [previewStatus, setPreviewStatus] = useState<PortfolioStatus>('draft')

	const parseScreenshots = (value: string): string[] =>
		value
			.split('\n')
			.map(item => item.trim())
			.filter(Boolean)

	const resetForm = () => {
		setTitle('')
		setDescription('')
		setScreenshotsText('')
		setProjectLink('')
		setGithubLink('')
		setLinkedinLink('')
		setPreviewStatus('draft')
		setEditingId(null)
	}

	const fillForm = (portfolio: PortfolioFull) => {
		setTitle(portfolio.title)
		setDescription(portfolio.description)
		setScreenshotsText(portfolio.screenshots.join('\n'))
		setProjectLink(portfolio.links.project ?? '')
		setGithubLink(portfolio.links.github ?? '')
		setLinkedinLink(portfolio.links.linkedin ?? '')
		setPreviewStatus(portfolio.status)
		setEditingId(portfolio.id)
	}

	const switchTab = (next: TabId) => {
		if (next === 'create') {
			resetForm()
		}
		if (next === 'list') {
			resetForm()
		}
		if (next === 'manage' && editingId) {
			const current = portfolios.find(item => item.id === editingId)
			if (!current) resetForm()
		}
		if (next === 'manage' && !editingId) {
			resetForm()
		}
		setTab(next)
	}

	const selectForEdit = (portfolio: PortfolioFull) => {
		fillForm(portfolio)
	}

	const handleCreate = () => {
		const screenshots = parseScreenshots(screenshotsText)

		if (!title.trim() || !description.trim() || screenshots.length === 0) {
			return
		}

		startTransition(async () => {
			await createPortfolioAction({
				studentId,
				groupId,
				title: title.trim(),
				description: description.trim(),
				screenshots,
				links: {
					project: emptyToNull(projectLink),
					github: emptyToNull(githubLink),
					linkedin: emptyToNull(linkedinLink),
				},
			})

			resetForm()
			setTab('list')
			router.refresh()
		})
	}

	const handleSave = () => {
		if (!editingId) return

		const screenshots = parseScreenshots(screenshotsText)

		if (!title.trim() || !description.trim() || screenshots.length === 0) {
			return
		}

		startTransition(async () => {
			await updatePortfolioAction(editingId, {
				title: title.trim(),
				description: description.trim(),
				screenshots,
				links: {
					project: emptyToNull(projectLink),
					github: emptyToNull(githubLink),
					linkedin: emptyToNull(linkedinLink),
				},
			})

			resetForm()
			setTab('list')
			router.refresh()
		})
	}

	const handleDelete = () => {
		if (!deleteTarget) return

		startTransition(async () => {
			await deletePortfolioAction(deleteTarget.id)

			if (editingId === deleteTarget.id) {
				resetForm()
			}

			setDeleteTarget(null)
			setTab('list')
			router.refresh()
		})
	}

	const previewScreenshots = parseScreenshots(screenshotsText)

	const previewPortfolio: PortfolioFull = {
		id: editingId ?? 'preview',
		studentId,
		groupId,
		title: title.trim() || 'Заголовок проекта',
		description:
			description.trim() ||
			'Здесь появится описание — напишите, что сделали и какими технологиями.',
		screenshots:
			previewScreenshots.length > 0
				? previewScreenshots
				: [PREVIEW_PLACEHOLDER_SCREENSHOT],
		links: {
			project: emptyToNull(projectLink),
			github: emptyToNull(githubLink),
			linkedin: emptyToNull(linkedinLink),
		},
		status: previewStatus,
		rejectReason: null,
		createdAt: '',
		updatedAt: '',
		publishedAt: null,
	}

	const renderFormFields = () => (
		<div className={styles.formFields}>
			<Input
				label='Заголовок'
				name='title'
				value={title}
				onChange={event => setTitle(event.target.value)}
				placeholder='Todo App на React'
				disabled={isPending}
				required
			/>
			<Textarea
				label='Описание'
				name='description'
				value={description}
				onChange={event => setDescription(event.target.value)}
				placeholder='Коротко: что сделали и какими технологиями'
				rows={4}
				disabled={isPending}
				required
			/>
			<Textarea
				label='Скриншоты (URL, каждый с новой строки)'
				name='screenshots'
				value={screenshotsText}
				onChange={event => setScreenshotsText(event.target.value)}
				placeholder={'https://…\nhttps://…'}
				rows={3}
				disabled={isPending}
				required
			/>
			<Input
				label='Ссылка на проект'
				name='project'
				value={projectLink}
				onChange={event => setProjectLink(event.target.value)}
				placeholder='https://…'
				disabled={isPending}
			/>
			<Input
				label='GitHub'
				name='github'
				value={githubLink}
				onChange={event => setGithubLink(event.target.value)}
				placeholder='https://github.com/…'
				disabled={isPending}
			/>
			<Input
				label='LinkedIn'
				name='linkedin'
				value={linkedinLink}
				onChange={event => setLinkedinLink(event.target.value)}
				placeholder='https://linkedin.com/in/…'
				disabled={isPending}
			/>
		</div>
	)

	const renderPreview = () => (
		<aside className={styles.previewAside}>
			<div className={styles.previewCard}>
				<h3 className={styles.previewTitle}>Превью карточки</h3>
				<p className={styles.previewText}>
					Так увидят гости на витрине (после публикации)
				</p>
				<div className={styles.previewWrap}>
					<PortfolioCard
						portfolio={previewPortfolio}
						studentName={studentName}
						courseName={courseName}
						showStatus
					/>
				</div>
			</div>
		</aside>
	)

	return (
		<>
			<header className={styles.header}>
				<div>
					<p className={styles.eyebrow}>Кабинет / Портфолио</p>
					<h1 className={styles.title}>Портфолио</h1>
					<p className={styles.subtitle}>
						Ваши проекты для витрины школы
					</p>
				</div>
			</header>

			<div className={styles.tabs} role='tablist' aria-label='Разделы портфолио'>
				{TABS.map(item => {
					const isActive = tab === item.id

					return (
						<button
							key={item.id}
							type='button'
							role='tab'
							aria-selected={isActive}
							className={[styles.tab, isActive ? styles.tabActive : '']
								.filter(Boolean)
								.join(' ')}
							onClick={() => switchTab(item.id)}
						>
							{item.label}
						</button>
					)
				})}
			</div>

			{tab === 'list' ? (
				portfolios.length === 0 ? (
					<p className={styles.empty}>Пока нет проектов</p>
				) : (
					<ul className={styles.list}>
						{portfolios.map(portfolio => (
							<li key={portfolio.id}>
								<PortfolioCard
									portfolio={portfolio}
									studentName={studentName}
									courseName={courseName}
									showStatus
								/>
							</li>
						))}
					</ul>
				)
			) : null}

			{tab === 'create' ? (
				<div className={styles.createShell}>
					<form
						className={styles.createForm}
						onSubmit={event => {
							event.preventDefault()
							handleCreate()
						}}
					>
						<div className={styles.formHeader}>
							<h2 className={styles.formTitle}>Новая карточка</h2>
							<p className={styles.formSubtitle}>
								Заполняйте слева — справа сразу видно, как будет выглядеть
							</p>
						</div>

						{renderFormFields()}

						<div className={styles.formActions}>
							<Button
								variant='secondary'
								onClick={() => switchTab('list')}
								disabled={isPending}
							>
								Отменить
							</Button>
							<Button type='submit' disabled={isPending}>
								{isPending ? (
									'Создание…'
								) : (
									<>
										Создать
										<PlusIcon size={16} />
									</>
								)}
							</Button>
						</div>
					</form>

					{renderPreview()}
				</div>
			) : null}

			{tab === 'manage' ? (
				<div className={styles.manageLayout}>
					{portfolios.length === 0 ? (
						<p className={styles.empty}>Пока нет проектов для правки</p>
					) : (
						<>
							<section className={styles.selectSection}>
								<h2 className={styles.selectTitle}>Выберите карточку</h2>
								<ul className={styles.selectList}>
									{portfolios.map(portfolio => {
										const isSelected = editingId === portfolio.id

										return (
											<li key={portfolio.id}>
												<div
													role='button'
													tabIndex={0}
													aria-pressed={isSelected}
													className={[
														styles.selectCard,
														isSelected ? styles.selectCardActive : '',
													]
														.filter(Boolean)
														.join(' ')}
													onClick={() => {
														if (!isPending) selectForEdit(portfolio)
													}}
													onKeyDown={event => {
														if (isPending) return
														if (
															event.key === 'Enter' ||
															event.key === ' '
														) {
															event.preventDefault()
															selectForEdit(portfolio)
														}
													}}
												>
													<div className={styles.selectCardInner}>
														<PortfolioCard
															portfolio={portfolio}
															studentName={studentName}
															courseName={courseName}
															showStatus
														/>
													</div>
												</div>
											</li>
										)
									})}
								</ul>
							</section>

							{editingId ? (
								<div className={styles.createShell}>
									<form
										className={styles.createForm}
										onSubmit={event => {
											event.preventDefault()
											handleSave()
										}}
									>
										<div className={styles.formHeader}>
											<h2 className={styles.formTitle}>
												Редактировать карточку
											</h2>
											<p className={styles.formSubtitle}>
												Изменения слева сразу видны справа
											</p>
										</div>

										{renderFormFields()}

										<div className={styles.formActions}>
											<DeleteButton
												onClick={() => {
													const current = portfolios.find(
														item => item.id === editingId,
													)
													if (current) setDeleteTarget(current)
												}}
												disabled={isPending}
											/>
											<Button type='submit' disabled={isPending}>
												{isPending ? 'Сохранение…' : 'Сохранить'}
											</Button>
										</div>
									</form>

									{renderPreview()}
								</div>
							) : (
								<p className={styles.selectHint}>
									Нажмите на карточку выше, чтобы редактировать или удалить
								</p>
							)}
						</>
					)}
				</div>
			) : null}

			<Modal
				open={Boolean(deleteTarget)}
				onClose={() => {
					if (!isPending) setDeleteTarget(null)
				}}
				title='Удалить карточку?'
			>
				<p className={styles.modalText}>
					Вы точно хотите удалить карточку «{deleteTarget?.title}»? Это действие
					нельзя отменить.
				</p>
				<div className={styles.modalActions}>
					<Button
						variant='secondary'
						onClick={() => setDeleteTarget(null)}
						disabled={isPending}
					>
						Отмена
					</Button>
					<DeleteButton onClick={handleDelete} disabled={isPending}>
						{isPending ? 'Удаление…' : 'Удалить'}
					</DeleteButton>
				</div>
			</Modal>
		</>
	)
}
