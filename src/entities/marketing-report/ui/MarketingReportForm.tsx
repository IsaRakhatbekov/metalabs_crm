'use client'

/**
 * Форма отчёта СММ — визард по разделам, один в один повторяющий структуру
 * присланного шаблона (Отчёт SMM-специалиста.pdf, разделы 1-13). Раздел 14
 * (вложения) не реализован, раздел 15/16 упрощены до простого fill+submit
 * без формального статуса — см. комментарий в entities/marketing-report/model/types.ts.
 */

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { CheckboxGroup } from '@/shared/ui/Checkbox'
import { DateField } from '@/shared/ui/DateField'
import { Input } from '@/shared/ui/Input'
import { Textarea } from '@/shared/ui/Textarea'
import {
	submitMarketingReportAction,
	type MarketingReportFormInput,
} from '../api/submitMarketingReportAction'
import {
	SOCIAL_NETWORK_LABEL,
	type MarketingReportSocialNetwork,
	type NextPeriodTask,
	type ReportAdCampaign,
	type ReportCompletedTask,
	type ReportContentItem,
	type ReportProblem,
} from '../model/types'
import { RepeatableItemsEditor } from './RepeatableItemsEditor'
import styles from './MarketingReportForm.module.scss'

const SOCIAL_NETWORK_ITEMS = Object.entries(SOCIAL_NETWORK_LABEL).map(([id, label]) => ({
	id,
	label,
	color: 'var(--color-primary)',
}))

const EMPTY_CONTENT_ITEM: Omit<ReportContentItem, 'id'> = {
	title: '',
	link: '',
	contentType: '',
	reach: 0,
	views: 0,
	likes: 0,
	comments: 0,
	shares: 0,
	saves: 0,
	note: '',
}

const CONTENT_ITEM_FIELDS = [
	{ key: 'title' as const, label: 'Название / описание', type: 'text' as const },
	{ key: 'link' as const, label: 'Ссылка на публикацию', type: 'text' as const },
	{ key: 'contentType' as const, label: 'Тип контента', type: 'text' as const },
	{ key: 'reach' as const, label: 'Охват', type: 'number' as const },
	{ key: 'views' as const, label: 'Просмотры', type: 'number' as const },
	{ key: 'likes' as const, label: 'Likes', type: 'number' as const },
	{ key: 'comments' as const, label: 'Comments', type: 'number' as const },
	{ key: 'shares' as const, label: 'Shares', type: 'number' as const },
	{ key: 'saves' as const, label: 'Saves', type: 'number' as const },
]

const BEST_CONTENT_FIELDS = [
	...CONTENT_ITEM_FIELDS,
	{ key: 'note' as const, label: 'Почему публикация хорошо сработала', type: 'textarea' as const },
]

const WORST_CONTENT_FIELDS = [
	...CONTENT_ITEM_FIELDS,
	{ key: 'note' as const, label: 'Почему контент показал плохой результат', type: 'textarea' as const },
]

const EMPTY_AD_CAMPAIGN: Omit<ReportAdCampaign, 'id'> = {
	name: '',
	platform: '',
	period: '',
	budget: 0,
	impressions: 0,
	reach: 0,
	clicks: 0,
	ctr: 0,
	cpc: 0,
	leadsCount: 0,
	cpl: 0,
	salesCount: 0,
	cac: 0,
	roas: 0,
	resultComment: '',
}

const AD_CAMPAIGN_FIELDS = [
	{ key: 'name' as const, label: 'Название кампании', type: 'text' as const },
	{ key: 'platform' as const, label: 'Платформа', type: 'text' as const },
	{ key: 'period' as const, label: 'Период', type: 'text' as const },
	{ key: 'budget' as const, label: 'Бюджет', type: 'number' as const },
	{ key: 'impressions' as const, label: 'Показы', type: 'number' as const },
	{ key: 'reach' as const, label: 'Охват', type: 'number' as const },
	{ key: 'clicks' as const, label: 'Клики', type: 'number' as const },
	{ key: 'ctr' as const, label: 'CTR', type: 'number' as const },
	{ key: 'cpc' as const, label: 'CPC', type: 'number' as const },
	{ key: 'leadsCount' as const, label: 'Количество лидов', type: 'number' as const },
	{ key: 'cpl' as const, label: 'CPL', type: 'number' as const },
	{ key: 'salesCount' as const, label: 'Количество продаж', type: 'number' as const },
	{ key: 'cac' as const, label: 'Стоимость привлечения клиента', type: 'number' as const },
	{ key: 'roas' as const, label: 'ROAS', type: 'number' as const },
	{ key: 'resultComment' as const, label: 'Результат / комментарий', type: 'textarea' as const },
]

const EMPTY_COMPLETED_TASK: Omit<ReportCompletedTask, 'id'> = {
	title: '',
	description: '',
	status: 'done',
}

const COMPLETED_TASK_FIELDS = [
	{ key: 'title' as const, label: 'Название задачи', type: 'text' as const },
	{ key: 'description' as const, label: 'Описание', type: 'textarea' as const },
	{
		key: 'status' as const,
		label: 'Статус',
		type: 'select' as const,
		options: [
			{ value: 'done', label: 'Выполнено' },
			{ value: 'partial', label: 'Частично выполнено' },
			{ value: 'not_done', label: 'Не выполнено' },
		],
	},
]

const EMPTY_PROBLEM: Omit<ReportProblem, 'id'> = {
	title: '',
	description: '',
	reason: '',
	whatWasDone: '',
	status: 'resolved',
}

const PROBLEM_FIELDS = [
	{ key: 'title' as const, label: 'Название', type: 'text' as const },
	{ key: 'description' as const, label: 'Описание проблемы', type: 'textarea' as const },
	{ key: 'reason' as const, label: 'Причина', type: 'textarea' as const },
	{ key: 'whatWasDone' as const, label: 'Что было сделано для решения', type: 'textarea' as const },
	{
		key: 'status' as const,
		label: 'Статус',
		type: 'select' as const,
		options: [
			{ value: 'resolved', label: 'Решено' },
			{ value: 'in_progress', label: 'В процессе' },
			{ value: 'not_resolved', label: 'Не решено' },
		],
	},
]

const EMPTY_NEXT_TASK: Omit<NextPeriodTask, 'id'> = {
	title: '',
	description: '',
	priority: 'medium',
}

const NEXT_TASK_FIELDS = [
	{ key: 'title' as const, label: 'Название', type: 'text' as const },
	{ key: 'description' as const, label: 'Описание', type: 'textarea' as const },
	{
		key: 'priority' as const,
		label: 'Приоритет',
		type: 'select' as const,
		options: [
			{ value: 'low', label: 'Низкий' },
			{ value: 'medium', label: 'Средний' },
			{ value: 'high', label: 'Высокий' },
		],
	},
]

const initialState: MarketingReportFormInput = {
	periodStart: '',
	periodEnd: '',
	socialNetworks: [],
	plannedPublications: 0,
	publishedPosts: 0,
	publishedReels: 0,
	publishedStories: 0,
	otherContent: '',
	planCompletionPercent: 0,
	followersStart: 0,
	followersEnd: 0,
	newFollowers: 0,
	unfollowed: 0,
	totalReach: 0,
	impressions: 0,
	videoViews: 0,
	reelsViews: 0,
	storiesViews: 0,
	likes: 0,
	comments: 0,
	shares: 0,
	saves: 0,
	engagementRatePercent: 0,
	incomingMessages: 0,
	newLeads: 0,
	applications: 0,
	trialSignups: 0,
	paidCount: 0,
	newStudentsFromSocial: 0,
	mainLeadSource: '',
	resultsComment: '',
	bestContent: [],
	worstContent: [],
	whatToImprove: '',
	adCampaigns: [],
	mainAudience: '',
	audienceChanges: '',
	mainInterests: '',
	bestTopics: '',
	mostInterestingTopics: '',
	additionalNotes: '',
	totalMessages: 0,
	processedMessages: 0,
	unprocessedMessages: 0,
	totalComments: 0,
	processedComments: 0,
	negativeCount: 0,
	positiveCount: 0,
	completedTasks: [],
	problems: [],
	whatWentWell: '',
	whatDidntWork: '',
	mainConclusions: '',
	recommendations: '',
	plannedPosts: 0,
	plannedReels: 0,
	plannedStories: 0,
	plannedFollowerGrowth: 0,
	plannedReach: 0,
	plannedLeads: 0,
	plannedApplications: 0,
	plannedSales: 0,
	nextPeriodTasks: [],
}

/**
 * Числовые поля во время редактирования хранят введённую строку (см.
 * numberField/RepeatableItemsEditor), а не число — переводит их обратно в
 * number перед отправкой на сервер, ориентируясь на типы шаблона (initialState
 * или emptyItem конкретного репитабл-раздела).
 */
function normalizeNumericFields<T extends Record<string, unknown>>(draft: T, template: T): T {
	const result = { ...draft }
	for (const key of Object.keys(template) as (keyof T)[]) {
		if (typeof template[key] === 'number') {
			const raw = draft[key]
			result[key] = (raw === '' || raw === null || raw === undefined
				? 0
				: Number(raw)) as T[typeof key]
		}
	}
	return result
}

const STEP_TITLES = [
	'1. Основная информация',
	'2. Контент за период',
	'3. Статистика соц. сетей',
	'4. Лиды и заявки',
	'5. Лучший контент',
	'6. Неэффективный контент',
	'7. Рекламные кампании',
	'8. Работа с аудиторией',
	'9. Сообщения и комментарии',
	'10. Выполненные задачи',
	'11. Проблемы за период',
	'12. Итоги периода',
	'13. Цели на следующий период',
]

export function MarketingReportForm() {
	const router = useRouter()
	const [step, setStep] = useState(0)
	const [form, setForm] = useState<MarketingReportFormInput>(initialState)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [error, setError] = useState('')
	const [success, setSuccess] = useState(false)

	const set = <K extends keyof MarketingReportFormInput>(
		key: K,
		value: MarketingReportFormInput[K],
	) => {
		setForm(current => ({ ...current, [key]: value }))
	}

	/**
	 * Числовые поля рендерятся как text+inputMode (не type='number' — у него
	 * стрелки-степпер и скролл-колесо меняют значение без спроса, плюс браузер
	 * форматирует дробную часть по локали). Значение хранится как введённая
	 * строка (позволяет спокойно набрать "20.8"), в реальное число превращается
	 * только перед отправкой — см. normalizeNumericFields в handleSubmit.
	 */
	const numberField = (key: keyof MarketingReportFormInput) => ({
		type: 'text' as const,
		inputMode: 'decimal' as const,
		value: String(form[key] ?? ''),
		onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
			const cleaned = event.target.value.replace(/[^\d.]/g, '')
			set(key, cleaned as unknown as MarketingReportFormInput[typeof key])
		},
	})

	const socialChecked = Object.fromEntries(
		SOCIAL_NETWORK_ITEMS.map(item => [
			item.id,
			form.socialNetworks.includes(item.id as MarketingReportSocialNetwork),
		]),
	)

	const isLastStep = step === STEP_TITLES.length - 1
	const isFirstStep = step === 0

	const goNext = () => setStep(current => Math.min(current + 1, STEP_TITLES.length - 1))
	const goBack = () => setStep(current => Math.max(current - 1, 0))

	const handleSubmit = () => {
		if (!form.periodStart || !form.periodEnd) {
			setError('Укажите отчётный период (раздел 1)')
			setStep(0)
			return
		}

		setError('')
		setIsSubmitting(true)
		;(async () => {
			const payload: MarketingReportFormInput = {
				...normalizeNumericFields(form, initialState),
				bestContent: form.bestContent.map(item =>
					normalizeNumericFields(item, { ...EMPTY_CONTENT_ITEM, id: item.id }),
				),
				worstContent: form.worstContent.map(item =>
					normalizeNumericFields(item, { ...EMPTY_CONTENT_ITEM, id: item.id }),
				),
				adCampaigns: form.adCampaigns.map(item =>
					normalizeNumericFields(item, { ...EMPTY_AD_CAMPAIGN, id: item.id }),
				),
			}

			const result = await submitMarketingReportAction(payload)
			setIsSubmitting(false)

			if (!result.ok) {
				setError(result.error)
				return
			}

			setSuccess(true)
			setForm(initialState)
			setStep(0)
			router.refresh()
		})()
	}

	return (
		<div className={styles.wizard}>
			<div className={styles.stepsNav}>
				{STEP_TITLES.map((title, index) => (
					<button
						key={title}
						type='button'
						onClick={() => setStep(index)}
						className={[styles.stepButton, index === step ? styles.stepButtonActive : '']
							.filter(Boolean)
							.join(' ')}
					>
						{index + 1}
					</button>
				))}
			</div>

			<div className={styles.stepCard}>
				<h2 className={styles.stepTitle}>{STEP_TITLES[step]}</h2>

				{step === 0 ? (
					<div className={styles.fieldsGrid}>
						<DateField
							label='Начало периода'
							value={form.periodStart}
							onChange={value => set('periodStart', value)}
						/>
						<DateField
							label='Конец периода'
							value={form.periodEnd}
							onChange={value => set('periodEnd', value)}
						/>
						<div className={styles.fullWidth}>
							<span className={styles.groupLabel}>Социальные сети</span>
							<CheckboxGroup
								aria-label='Социальные сети'
								items={SOCIAL_NETWORK_ITEMS}
								checked={socialChecked}
								onCheckedChange={(id, next) => {
									const value = id as MarketingReportSocialNetwork
									setForm(current => ({
										...current,
										socialNetworks: next
											? [...current.socialNetworks, value]
											: current.socialNetworks.filter(item => item !== value),
									}))
								}}
							/>
						</div>
					</div>
				) : null}

				{step === 1 ? (
					<div className={styles.fieldsGrid}>
						<Input label='Запланировано публикаций' {...numberField('plannedPublications')} />
						<Input label='Опубликовано постов' {...numberField('publishedPosts')} />
						<Input label='Опубликовано Reels / видео' {...numberField('publishedReels')} />
						<Input label='Опубликовано Stories' {...numberField('publishedStories')} />
						<Input label='Выполнение контент-плана (%)' {...numberField('planCompletionPercent')} />
						<div className={styles.fullWidth}>
							<Textarea
								label='Другой контент'
								value={form.otherContent}
								onChange={event => set('otherContent', event.target.value)}
								rows={2}
							/>
						</div>
					</div>
				) : null}

				{step === 2 ? (
					<div className={styles.fieldsGrid}>
						<p className={[styles.groupLabel, styles.fullWidth].join(' ')}>Подписчики</p>
						<Input label='Подписчики на начало периода' {...numberField('followersStart')} />
						<Input label='Подписчики на конец периода' {...numberField('followersEnd')} />
						<Input label='Новые подписчики' {...numberField('newFollowers')} />
						<Input label='Отписались' {...numberField('unfollowed')} />

						<p className={[styles.groupLabel, styles.fullWidth].join(' ')}>Охват и просмотры</p>
						<Input label='Общий охват' {...numberField('totalReach')} />
						<Input label='Показы (Impressions)' {...numberField('impressions')} />
						<Input label='Просмотры видео' {...numberField('videoViews')} />
						<Input label='Просмотры Reels' {...numberField('reelsViews')} />
						<Input label='Просмотры Stories' {...numberField('storiesViews')} />

						<p className={[styles.groupLabel, styles.fullWidth].join(' ')}>Вовлечённость</p>
						<Input label='Likes' {...numberField('likes')} />
						<Input label='Comments' {...numberField('comments')} />
						<Input label='Shares' {...numberField('shares')} />
						<Input label='Saves' {...numberField('saves')} />
						<Input label='Engagement Rate (%)' {...numberField('engagementRatePercent')} />
					</div>
				) : null}

				{step === 3 ? (
					<div className={styles.fieldsGrid}>
						<Input label='Входящие сообщения' {...numberField('incomingMessages')} />
						<Input label='Новые лиды' {...numberField('newLeads')} />
						<Input label='Заявки на обучение' {...numberField('applications')} />
						<Input label='Записались на пробный урок' {...numberField('trialSignups')} />
						<Input label='Оплатили обучение' {...numberField('paidCount')} />
						<Input label='Новые студенты из соц. сетей' {...numberField('newStudentsFromSocial')} />
						<Input
							label='Основной источник лидов'
							value={form.mainLeadSource}
							onChange={event => set('mainLeadSource', event.target.value)}
						/>
						<div className={styles.fullWidth}>
							<Textarea
								label='Комментарий по результатам'
								value={form.resultsComment}
								onChange={event => set('resultsComment', event.target.value)}
								rows={2}
							/>
						</div>
					</div>
				) : null}

				{step === 4 ? (
					<RepeatableItemsEditor
						items={form.bestContent}
						onChange={items => set('bestContent', items)}
						fields={BEST_CONTENT_FIELDS}
						itemLabel='Публикация'
						emptyItem={EMPTY_CONTENT_ITEM}
					/>
				) : null}

				{step === 5 ? (
					<>
						<RepeatableItemsEditor
							items={form.worstContent}
							onChange={items => set('worstContent', items)}
							fields={WORST_CONTENT_FIELDS}
							itemLabel='Публикация'
							emptyItem={EMPTY_CONTENT_ITEM}
						/>
						<Textarea
							label='Что можно улучшить'
							value={form.whatToImprove}
							onChange={event => set('whatToImprove', event.target.value)}
							rows={2}
							className={styles.topGap}
						/>
					</>
				) : null}

				{step === 6 ? (
					<RepeatableItemsEditor
						items={form.adCampaigns}
						onChange={items => set('adCampaigns', items)}
						fields={AD_CAMPAIGN_FIELDS}
						itemLabel='Кампания'
						emptyItem={EMPTY_AD_CAMPAIGN}
					/>
				) : null}

				{step === 7 ? (
					<div className={styles.fieldsGrid}>
						<div className={styles.fullWidth}>
							<Textarea
								label='Основная аудитория'
								value={form.mainAudience}
								onChange={event => set('mainAudience', event.target.value)}
								rows={2}
							/>
						</div>
						<div className={styles.fullWidth}>
							<Textarea
								label='Изменения в аудитории'
								value={form.audienceChanges}
								onChange={event => set('audienceChanges', event.target.value)}
								rows={2}
							/>
						</div>
						<div className={styles.fullWidth}>
							<Textarea
								label='Основные интересы аудитории'
								value={form.mainInterests}
								onChange={event => set('mainInterests', event.target.value)}
								rows={2}
							/>
						</div>
						<div className={styles.fullWidth}>
							<Textarea
								label='Какие темы получили лучший отклик'
								value={form.bestTopics}
								onChange={event => set('bestTopics', event.target.value)}
								rows={2}
							/>
						</div>
						<div className={styles.fullWidth}>
							<Textarea
								label='Какие темы вызвали наибольший интерес'
								value={form.mostInterestingTopics}
								onChange={event => set('mostInterestingTopics', event.target.value)}
								rows={2}
							/>
						</div>
						<div className={styles.fullWidth}>
							<Textarea
								label='Дополнительные наблюдения'
								value={form.additionalNotes}
								onChange={event => set('additionalNotes', event.target.value)}
								rows={2}
							/>
						</div>
					</div>
				) : null}

				{step === 8 ? (
					<div className={styles.fieldsGrid}>
						<Input label='Всего входящих сообщений' {...numberField('totalMessages')} />
						<Input label='Обработано сообщений' {...numberField('processedMessages')} />
						<Input label='Необработано сообщений' {...numberField('unprocessedMessages')} />
						<Input label='Всего комментариев' {...numberField('totalComments')} />
						<Input label='Обработано комментариев' {...numberField('processedComments')} />
						<Input label='Негативные обращения' {...numberField('negativeCount')} />
						<Input label='Положительные отзывы' {...numberField('positiveCount')} />
					</div>
				) : null}

				{step === 9 ? (
					<RepeatableItemsEditor
						items={form.completedTasks}
						onChange={items => set('completedTasks', items)}
						fields={COMPLETED_TASK_FIELDS}
						itemLabel='Задача'
						emptyItem={EMPTY_COMPLETED_TASK}
					/>
				) : null}

				{step === 10 ? (
					<RepeatableItemsEditor
						items={form.problems}
						onChange={items => set('problems', items)}
						fields={PROBLEM_FIELDS}
						itemLabel='Проблема'
						emptyItem={EMPTY_PROBLEM}
					/>
				) : null}

				{step === 11 ? (
					<div className={styles.fieldsGrid}>
						<div className={styles.fullWidth}>
							<Textarea
								label='Что получилось хорошо?'
								value={form.whatWentWell}
								onChange={event => set('whatWentWell', event.target.value)}
								rows={3}
							/>
						</div>
						<div className={styles.fullWidth}>
							<Textarea
								label='Что не получилось?'
								value={form.whatDidntWork}
								onChange={event => set('whatDidntWork', event.target.value)}
								rows={3}
							/>
						</div>
						<div className={styles.fullWidth}>
							<Textarea
								label='Основные выводы'
								value={form.mainConclusions}
								onChange={event => set('mainConclusions', event.target.value)}
								rows={3}
							/>
						</div>
						<div className={styles.fullWidth}>
							<Textarea
								label='Рекомендации'
								value={form.recommendations}
								onChange={event => set('recommendations', event.target.value)}
								rows={3}
							/>
						</div>
					</div>
				) : null}

				{step === 12 ? (
					<>
						<p className={styles.groupLabel}>Плановые показатели</p>
						<div className={styles.fieldsGrid}>
							<Input label='План публикаций' {...numberField('plannedPosts')} />
							<Input label='План Reels / видео' {...numberField('plannedReels')} />
							<Input label='План Stories' {...numberField('plannedStories')} />
							<Input label='План прироста подписчиков' {...numberField('plannedFollowerGrowth')} />
							<Input label='План охвата' {...numberField('plannedReach')} />
							<Input label='План лидов' {...numberField('plannedLeads')} />
							<Input label='План заявок' {...numberField('plannedApplications')} />
							<Input label='План продаж' {...numberField('plannedSales')} />
						</div>
						<p className={[styles.groupLabel, styles.topGap].join(' ')}>Основные задачи</p>
						<RepeatableItemsEditor
							items={form.nextPeriodTasks}
							onChange={items => set('nextPeriodTasks', items)}
							fields={NEXT_TASK_FIELDS}
							itemLabel='Задача'
							emptyItem={EMPTY_NEXT_TASK}
						/>
					</>
				) : null}
			</div>

			{error ? <p className={styles.error}>{error}</p> : null}
			{success ? <p className={styles.success}>Отчёт отправлен директору, спасибо!</p> : null}

			<div className={styles.actions}>
				<Button type='button' variant='secondary' onClick={goBack} disabled={isFirstStep}>
					Назад
				</Button>
				{isLastStep ? (
					<Button type='button' onClick={handleSubmit} disabled={isSubmitting}>
						{isSubmitting ? 'Отправка…' : 'Отправить отчёт'}
					</Button>
				) : (
					<Button type='button' onClick={goNext}>
						Далее
					</Button>
				)}
			</div>
		</div>
	)
}
