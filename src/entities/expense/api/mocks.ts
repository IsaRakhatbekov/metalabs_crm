import type { ExpenseCategoryFull, ExpenseRecordFull } from '../model/types'

export const expenseCategoriesMock: ExpenseCategoryFull[] = [
	{ id: 'utilities', name: 'Коммуналка' },
	{ id: 'supplies', name: 'Канцелярия' },
	{ id: 'internet', name: 'Интернет' },
	{ id: 'salaries', name: 'Зарплаты' },
	{ id: 'other', name: 'Прочее' },
]

export const expenseRecordsMock: ExpenseRecordFull[] = [
	{
		id: 'exp-1',
		categoryId: 'utilities',
		categoryLabel: 'Коммуналка',
		amount: 12000,
		date: '2026-07-05',
		note: 'Свет + вода за июль',
		recordedBy: 'user-dir1',
		source: 'manual',
		createdAt: '2026-07-05',
	},
	{
		id: 'exp-2',
		categoryId: 'internet',
		categoryLabel: 'Интернет',
		amount: 2500,
		date: '2026-07-10',
		note: null,
		recordedBy: 'user-dir1',
		source: 'manual',
		createdAt: '2026-07-10',
	},
	{
		id: 'exp-3',
		categoryId: 'supplies',
		categoryLabel: 'Канцелярия',
		amount: 1800,
		date: '2026-07-18',
		note: 'Бумага, маркеры',
		recordedBy: 'user-dir1',
		source: 'manual',
		createdAt: '2026-07-18',
	},
	{
		id: 'exp-4',
		categoryId: 'utilities',
		categoryLabel: 'Коммуналка',
		amount: 11500,
		date: '2026-08-02',
		note: 'Свет + вода за август',
		recordedBy: 'user-dir1',
		source: 'manual',
		createdAt: '2026-08-02',
	},
]
