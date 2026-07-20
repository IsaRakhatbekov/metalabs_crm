/** Моки портфолио, пока бэк не готов. */

import type { PortfolioFull } from '../model/types'

export const portfoliosMock: PortfolioFull[] = [
	{
		id: 'portfolio-1',
		studentId: 'user-st1',
		groupId: 'group-1',
		title: 'Todo App на React',
		description:
			'Список задач с фильтрами и локальным сохранением. Практика хуков и компонентов.',
		screenshots: [
			'https://picsum.photos/seed/metalabs-todo/800/500',
			'https://picsum.photos/seed/metalabs-todo-2/800/500',
		],
		links: {
			project: 'https://example.com/todo-app',
			github: 'https://github.com/example/todo-app',
			linkedin: null,
		},
		status: 'draft',
		rejectReason: null,
		createdAt: '2026-06-10T12:00:00.000Z',
		updatedAt: '2026-06-12T09:30:00.000Z',
		publishedAt: null,
	},
	{
		id: 'portfolio-2',
		studentId: 'user-st1',
		groupId: 'group-1',
		title: 'Лендинг кофейни',
		description:
			'Адаптивный лендинг: hero, меню, форма заявки. Вёрстка по макету из Figma.',
		screenshots: [
			'https://picsum.photos/seed/metalabs-coffee/800/500',
			'https://picsum.photos/seed/metalabs-coffee-2/800/500',
			'https://picsum.photos/seed/metalabs-coffee-3/800/500',
		],
		links: {
			project: 'https://example.com/coffee-landing',
			github: 'https://github.com/example/coffee-landing',
			linkedin: null,
		},
		status: 'pending',
		rejectReason: null,
		createdAt: '2026-06-15T10:00:00.000Z',
		updatedAt: '2026-06-16T14:00:00.000Z',
		publishedAt: null,
	},
	{
		id: 'portfolio-3',
		studentId: 'user-st2',
		groupId: 'group-1',
		title: 'Weather Widget',
		description:
			'Виджет погоды: запрос к API, лоадеры и обработка ошибок. Чистый JS + CSS.',
		screenshots: [
			'https://picsum.photos/seed/metalabs-weather/800/500',
			'https://picsum.photos/seed/metalabs-weather-2/800/500',
		],
		links: {
			project: 'https://example.com/weather-widget',
			github: 'https://github.com/example/weather-widget',
			linkedin: null,
		},
		status: 'rejected',
		rejectReason: 'Нужен более читаемый скриншот и описание, что умеет виджет.',
		createdAt: '2026-05-20T11:00:00.000Z',
		updatedAt: '2026-05-22T16:00:00.000Z',
		publishedAt: null,
	},
	{
		id: 'portfolio-4',
		studentId: 'user-st3',
		groupId: 'group-1',
		title: 'Калькулятор расходов',
		description:
			'Учёт трат по категориям, график за месяц. React + локальное хранилище.',
		screenshots: [
			'https://picsum.photos/seed/metalabs-budget/800/500',
			'https://picsum.photos/seed/metalabs-budget-2/800/500',
		],
		links: {
			project: 'https://example.com/budget-app',
			github: 'https://github.com/example/budget-app',
			linkedin: 'https://linkedin.com/in/example',
		},
		status: 'published',
		rejectReason: null,
		createdAt: '2026-04-01T09:00:00.000Z',
		updatedAt: '2026-04-05T12:00:00.000Z',
		publishedAt: '2026-04-05T12:00:00.000Z',
	},
	{
		id: 'portfolio-5',
		studentId: 'user-st6',
		groupId: 'group-3',
		title: 'Дизайн мобильного банка',
		description:
			'UI-кит и экраны: онбординг, баланс, переводы. Макет в Figma + прототип.',
		screenshots: [
			'https://picsum.photos/seed/metalabs-bank/800/500',
			'https://picsum.photos/seed/metalabs-bank-2/800/500',
			'https://picsum.photos/seed/metalabs-bank-3/800/500',
		],
		links: {
			project: 'https://www.figma.com/file/example-bank',
			github: null,
			linkedin: 'https://linkedin.com/in/example-timur',
		},
		status: 'published',
		rejectReason: null,
		createdAt: '2026-02-10T10:00:00.000Z',
		updatedAt: '2026-02-12T15:00:00.000Z',
		publishedAt: '2026-02-12T15:00:00.000Z',
	},
	{
		id: 'portfolio-6',
		studentId: 'user-st7',
		groupId: 'group-3',
		title: 'Редизайн сайта школы',
		description:
			'Концепт главной и страницы курсов: типографика, сетка, тёмная тема.',
		screenshots: [
			'https://picsum.photos/seed/metalabs-school/800/500',
			'https://picsum.photos/seed/metalabs-school-2/800/500',
		],
		links: {
			project: 'https://www.figma.com/file/example-school',
			github: null,
			linkedin: null,
		},
		status: 'published',
		rejectReason: null,
		createdAt: '2026-02-18T11:00:00.000Z',
		updatedAt: '2026-02-20T09:00:00.000Z',
		publishedAt: '2026-02-20T09:00:00.000Z',
	},
	{
		id: 'portfolio-7',
		studentId: 'user-st8',
		groupId: 'group-3',
		title: 'Дашборд аналитики',
		description:
			'Админ-панель: карточки метрик, таблица, фильтры. UX-поток и UI-компоненты.',
		screenshots: [
			'https://picsum.photos/seed/metalabs-dashboard/800/500',
			'https://picsum.photos/seed/metalabs-dashboard-2/800/500',
		],
		links: {
			project: 'https://example.com/analytics-dashboard',
			github: 'https://github.com/example/analytics-dashboard',
			linkedin: null,
		},
		status: 'published',
		rejectReason: null,
		createdAt: '2026-01-25T08:00:00.000Z',
		updatedAt: '2026-01-28T13:00:00.000Z',
		publishedAt: '2026-01-28T13:00:00.000Z',
	},
	{
		id: 'portfolio-8',
		studentId: 'user-st4',
		groupId: 'group-2',
		title: 'Telegram-бот напоминаний',
		description:
			'Бот на Python: напоминания по расписанию, команды /start и /list.',
		screenshots: [
			'https://picsum.photos/seed/metalabs-bot/800/500',
			'https://picsum.photos/seed/metalabs-bot-2/800/500',
		],
		links: {
			project: null,
			github: 'https://github.com/example/reminder-bot',
			linkedin: null,
		},
		status: 'pending',
		rejectReason: null,
		createdAt: '2026-07-01T10:00:00.000Z',
		updatedAt: '2026-07-01T10:00:00.000Z',
		publishedAt: null,
	},
]
