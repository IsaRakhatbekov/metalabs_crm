'use client'

/** Полный просмотр отчёта СММ для директора + необязательный комментарий. */

import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { Button } from '@/shared/ui/Button'
import { Textarea } from '@/shared/ui/Textarea'
import { setDirectorCommentAction } from '../api/setDirectorCommentAction'
import {
	NEXT_PERIOD_TASK_PRIORITY_LABEL,
	REPORT_PROBLEM_STATUS_LABEL,
	REPORT_TASK_STATUS_LABEL,
	SOCIAL_NETWORK_LABEL,
	type MarketingReportFull,
} from '../model/types'
import styles from './MarketingReportDetail.module.scss'

function formatRuDate(value: string): string {
	const [year, month, day] = value.split('-')
	if (!year || !month || !day) return value
	return `${day}.${month}.${year}`
}

function formatRuDateTime(value: string): string {
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return value
	return date.toLocaleString('ru-RU', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	})
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<article className={styles.section}>
			<h2 className={styles.sectionTitle}>{title}</h2>
			{children}
		</article>
	)
}

function Field({ label, value }: { label: string; value: string | number }) {
	return (
		<div className={styles.field}>
			<span className={styles.fieldLabel}>{label}</span>
			<span className={styles.fieldValue}>{value === '' ? '—' : value}</span>
		</div>
	)
}

type MarketingReportDetailProps = {
	report: MarketingReportFull
	editableComment?: boolean
}

export function MarketingReportDetail({
	report,
	editableComment = false,
}: MarketingReportDetailProps) {
	const router = useRouter()
	const [comment, setComment] = useState(report.directorComment ?? '')
	const [isSaving, setIsSaving] = useState(false)
	const [error, setError] = useState('')
	const [success, setSuccess] = useState(false)

	const handleSaveComment = () => {
		setError('')
		setSuccess(false)
		setIsSaving(true)
		;(async () => {
			const result = await setDirectorCommentAction(report.id, comment)
			setIsSaving(false)

			if (!result.ok) {
				setError(result.error)
				return
			}

			setSuccess(true)
			router.refresh()
		})()
	}

	return (
		<div className={styles.root}>
			<Section title='1. Основная информация'>
				<div className={styles.fieldsGrid}>
					<Field label='Отправитель' value={report.submittedByName} />
					<Field
						label='Период'
						value={`${formatRuDate(report.periodStart)} — ${formatRuDate(report.periodEnd)}`}
					/>
					<Field label='Отправлено' value={formatRuDateTime(report.submittedAt)} />
					<Field
						label='Социальные сети'
						value={
							report.socialNetworks.map(network => SOCIAL_NETWORK_LABEL[network]).join(', ') ||
							'—'
						}
					/>
				</div>
			</Section>

			<Section title='2. Контент за период'>
				<div className={styles.fieldsGrid}>
					<Field label='Запланировано публикаций' value={report.plannedPublications} />
					<Field label='Опубликовано постов' value={report.publishedPosts} />
					<Field label='Опубликовано Reels / видео' value={report.publishedReels} />
					<Field label='Опубликовано Stories' value={report.publishedStories} />
					<Field label='Выполнение плана (%)' value={report.planCompletionPercent} />
					<Field label='Другой контент' value={report.otherContent} />
				</div>
			</Section>

			<Section title='3. Статистика социальных сетей'>
				<div className={styles.fieldsGrid}>
					<Field label='Подписчики на начало' value={report.followersStart} />
					<Field label='Подписчики на конец' value={report.followersEnd} />
					<Field label='Новые подписчики' value={report.newFollowers} />
					<Field label='Отписались' value={report.unfollowed} />
					<Field label='Общий охват' value={report.totalReach} />
					<Field label='Показы' value={report.impressions} />
					<Field label='Просмотры видео' value={report.videoViews} />
					<Field label='Просмотры Reels' value={report.reelsViews} />
					<Field label='Просмотры Stories' value={report.storiesViews} />
					<Field label='Likes' value={report.likes} />
					<Field label='Comments' value={report.comments} />
					<Field label='Shares' value={report.shares} />
					<Field label='Saves' value={report.saves} />
					<Field label='Engagement Rate (%)' value={report.engagementRatePercent} />
				</div>
			</Section>

			<Section title='4. Лиды и заявки'>
				<div className={styles.fieldsGrid}>
					<Field label='Входящие сообщения' value={report.incomingMessages} />
					<Field label='Новые лиды' value={report.newLeads} />
					<Field label='Заявки на обучение' value={report.applications} />
					<Field label='Записались на пробный урок' value={report.trialSignups} />
					<Field label='Оплатили обучение' value={report.paidCount} />
					<Field label='Новые студенты из соц. сетей' value={report.newStudentsFromSocial} />
					<Field label='Основной источник лидов' value={report.mainLeadSource} />
					<Field label='Комментарий по результатам' value={report.resultsComment} />
				</div>
			</Section>

			<Section title='5. Лучший контент'>
				{report.bestContent.length === 0 ? (
					<p className={styles.empty}>Не заполнено</p>
				) : (
					report.bestContent.map((item, index) => (
						<div key={item.id} className={styles.itemCard}>
							<span className={styles.itemTitle}>
								{index + 1}. {item.title || 'Без названия'}
							</span>
							<span className={styles.itemMeta}>
								{item.contentType} · охват {item.reach} · просмотры {item.views} · ❤ {item.likes}{' '}
								· 💬 {item.comments} · ↗ {item.shares} · ⭐ {item.saves}
							</span>
							{item.link ? <span className={styles.itemMeta}>{item.link}</span> : null}
							{item.note ? <span className={styles.itemMeta}>{item.note}</span> : null}
						</div>
					))
				)}
			</Section>

			<Section title='6. Неэффективный контент'>
				{report.worstContent.length === 0 ? (
					<p className={styles.empty}>Не заполнено</p>
				) : (
					report.worstContent.map((item, index) => (
						<div key={item.id} className={styles.itemCard}>
							<span className={styles.itemTitle}>
								{index + 1}. {item.title || 'Без названия'}
							</span>
							<span className={styles.itemMeta}>
								{item.contentType} · охват {item.reach} · просмотры {item.views} · ❤ {item.likes}{' '}
								· 💬 {item.comments} · ↗ {item.shares} · ⭐ {item.saves}
							</span>
							{item.link ? <span className={styles.itemMeta}>{item.link}</span> : null}
							{item.note ? <span className={styles.itemMeta}>{item.note}</span> : null}
						</div>
					))
				)}
				{report.whatToImprove ? (
					<div className={styles.field}>
						<span className={styles.fieldLabel}>Что можно улучшить</span>
						<span className={styles.fieldValue}>{report.whatToImprove}</span>
					</div>
				) : null}
			</Section>

			<Section title='7. Рекламные кампании'>
				{report.adCampaigns.length === 0 ? (
					<p className={styles.empty}>Реклама за период не запускалась</p>
				) : (
					report.adCampaigns.map((campaign, index) => (
						<div key={campaign.id} className={styles.itemCard}>
							<span className={styles.itemTitle}>
								{index + 1}. {campaign.name || 'Без названия'} ({campaign.platform})
							</span>
							<span className={styles.itemMeta}>
								Бюджет {campaign.budget} · показы {campaign.impressions} · клики{' '}
								{campaign.clicks} · CTR {campaign.ctr} · CPC {campaign.cpc} · лиды{' '}
								{campaign.leadsCount} · CPL {campaign.cpl} · продажи {campaign.salesCount} ·
								CAC {campaign.cac} · ROAS {campaign.roas}
							</span>
							{campaign.resultComment ? (
								<span className={styles.itemMeta}>{campaign.resultComment}</span>
							) : null}
						</div>
					))
				)}
			</Section>

			<Section title='8. Работа с аудиторией'>
				<div className={styles.fieldsGrid}>
					<Field label='Основная аудитория' value={report.mainAudience} />
					<Field label='Изменения в аудитории' value={report.audienceChanges} />
					<Field label='Основные интересы' value={report.mainInterests} />
					<Field label='Темы с лучшим откликом' value={report.bestTopics} />
					<Field label='Темы с наибольшим интересом' value={report.mostInterestingTopics} />
					<Field label='Доп. наблюдения' value={report.additionalNotes} />
				</div>
			</Section>

			<Section title='9. Сообщения и комментарии'>
				<div className={styles.fieldsGrid}>
					<Field label='Всего сообщений' value={report.totalMessages} />
					<Field label='Обработано сообщений' value={report.processedMessages} />
					<Field label='Необработано сообщений' value={report.unprocessedMessages} />
					<Field label='Всего комментариев' value={report.totalComments} />
					<Field label='Обработано комментариев' value={report.processedComments} />
					<Field label='Негативные обращения' value={report.negativeCount} />
					<Field label='Положительные отзывы' value={report.positiveCount} />
				</div>
			</Section>

			<Section title='10. Выполненные задачи'>
				{report.completedTasks.length === 0 ? (
					<p className={styles.empty}>Не заполнено</p>
				) : (
					report.completedTasks.map((task, index) => (
						<div key={task.id} className={styles.itemCard}>
							<span className={styles.itemTitle}>
								{index + 1}. {task.title || 'Без названия'}{' '}
								<span className={styles.badge}>{REPORT_TASK_STATUS_LABEL[task.status]}</span>
							</span>
							{task.description ? (
								<span className={styles.itemMeta}>{task.description}</span>
							) : null}
						</div>
					))
				)}
			</Section>

			<Section title='11. Проблемы за период'>
				{report.problems.length === 0 ? (
					<p className={styles.empty}>Проблем не отмечено</p>
				) : (
					report.problems.map((problem, index) => (
						<div key={problem.id} className={styles.itemCard}>
							<span className={styles.itemTitle}>
								{index + 1}. {problem.title || 'Без названия'}{' '}
								<span className={styles.badge}>
									{REPORT_PROBLEM_STATUS_LABEL[problem.status]}
								</span>
							</span>
							{problem.description ? (
								<span className={styles.itemMeta}>{problem.description}</span>
							) : null}
							{problem.reason ? (
								<span className={styles.itemMeta}>Причина: {problem.reason}</span>
							) : null}
							{problem.whatWasDone ? (
								<span className={styles.itemMeta}>Решение: {problem.whatWasDone}</span>
							) : null}
						</div>
					))
				)}
			</Section>

			<Section title='12. Итоги периода'>
				<div className={styles.fieldsGrid}>
					<Field label='Что получилось хорошо' value={report.whatWentWell} />
					<Field label='Что не получилось' value={report.whatDidntWork} />
					<Field label='Основные выводы' value={report.mainConclusions} />
					<Field label='Рекомендации' value={report.recommendations} />
				</div>
			</Section>

			<Section title='13. Цели на следующий период'>
				<div className={styles.fieldsGrid}>
					<Field label='План публикаций' value={report.plannedPosts} />
					<Field label='План Reels / видео' value={report.plannedReels} />
					<Field label='План Stories' value={report.plannedStories} />
					<Field label='План прироста подписчиков' value={report.plannedFollowerGrowth} />
					<Field label='План охвата' value={report.plannedReach} />
					<Field label='План лидов' value={report.plannedLeads} />
					<Field label='План заявок' value={report.plannedApplications} />
					<Field label='План продаж' value={report.plannedSales} />
				</div>
				{report.nextPeriodTasks.length === 0 ? (
					<p className={styles.empty}>Задачи не указаны</p>
				) : (
					report.nextPeriodTasks.map((task, index) => (
						<div key={task.id} className={styles.itemCard}>
							<span className={styles.itemTitle}>
								{index + 1}. {task.title || 'Без названия'}{' '}
								<span className={styles.badge}>
									{NEXT_PERIOD_TASK_PRIORITY_LABEL[task.priority]}
								</span>
							</span>
							{task.description ? (
								<span className={styles.itemMeta}>{task.description}</span>
							) : null}
						</div>
					))
				)}
			</Section>

			{editableComment ? (
				<Section title='Комментарий директора'>
					<div className={styles.commentForm}>
						<Textarea
							value={comment}
							onChange={event => setComment(event.target.value)}
							rows={3}
							placeholder='Необязательный комментарий по отчёту'
							disabled={isSaving}
						/>
						{error ? <p className={styles.error}>{error}</p> : null}
						{success ? <p className={styles.success}>Сохранено</p> : null}
						<Button type='button' variant='secondary' onClick={handleSaveComment} disabled={isSaving}>
							{isSaving ? 'Сохранение…' : 'Сохранить комментарий'}
						</Button>
					</div>
				</Section>
			) : report.directorComment ? (
				<Section title='Комментарий директора'>
					<p className={styles.fieldValue}>{report.directorComment}</p>
				</Section>
			) : null}
		</div>
	)
}
