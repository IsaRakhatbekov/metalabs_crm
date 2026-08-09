import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import type { ExpenseCategoryFull } from '@/entities/expense/model/types'
import type { EmployeeFull } from '@/entities/employee/model/types'
import { ANTHROPIC_API_KEY } from './config'

const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY })

const DirectorMessageExtraction = z.object({
	intent: z
		.enum(['expense', 'advance', 'piece-payment'])
		.describe(
			'expense — обычная затрата компании (в т.ч. общая выплата зарплаты без привязки к конкретному человеку). ' +
				'advance — именно аванс конкретному сотруднику (предоплата будущей зарплаты, не расход компании). ' +
				'piece-payment — оплата конкретному сотруднику за уже сделанную разовую работу (например видеографу за ролик) — не предоплата, а сама заработанная сумма.',
		),
	amount: z.number().describe('Сумма в сомах'),
	date: z
		.string()
		.describe('Дата операции в формате YYYY-MM-DD'),
	note: z
		.string()
		.describe('Короткое уточнение из текста; пустая строка, если нечего добавить'),
	categoryId: z
		.string()
		.nullable()
		.describe(
			'Только когда intent="expense": id подходящей категории из списка; null, если ни одна не подходит',
		),
	categoryName: z
		.string()
		.describe(
			'Только когда intent="expense": название категории — существующее из списка, либо новое, если ни одна не подошла',
		),
	employeeId: z
		.string()
		.nullable()
		.describe(
			'id сотрудника из списка, если в тексте однозначно назван конкретный человек (с учётом падежей и сокращений имени). ' +
				'null, если человек не назван, назван слишком расплывчато, или совпадает сразу с несколькими сотрудниками.',
		),
	employeeName: z
		.string()
		.describe(
			'Как сотрудник упомянут в тексте дословно (для проверки директором); пустая строка, если никто не упомянут',
		),
})

export type DirectorMessageExtraction = z.infer<typeof DirectorMessageExtraction>

/** Текст (уже расшифрованное голосовое, либо обычное сообщение) → структурированное намерение директора. */
export async function extractDirectorMessage(
	transcript: string,
	categories: ExpenseCategoryFull[],
	employees: EmployeeFull[],
	today: string,
): Promise<DirectorMessageExtraction> {
	const categoryList = categories.map(c => `${c.id}: ${c.name}`).join('\n')
	const employeeList = employees
		.map(e => `${e.id}: ${e.fullName}`)
		.join('\n')

	const response = await anthropic.messages.parse({
		model: 'claude-opus-5',
		max_tokens: 1024,
		output_config: {
			format: zodOutputFormat(DirectorMessageExtraction),
		},
		system: `Ты помогаешь директору школы фиксировать финансовые операции по сообщениям в Telegram (обычно это расшифровка голосового): затраты компании (коммуналка, зарплаты и т.п.) и авансы сотрудникам.
Сегодняшняя дата: ${today}.

Существующие категории затрат (id: название):
${categoryList}

Действующие сотрудники (id: ФИО):
${employeeList}

Правила:
1. Определи intent: "advance" — только если явно речь про аванс/предоплату конкретному сотруднику. "piece-payment" — если речь про оплату конкретному сотруднику за уже сделанную разовую работу (например «заплатили видеографу 2000 за ролик», «отдали за смонтированное видео») — не предоплата, а сама выплата. Во всех остальных случаях (включая обычную выплату зарплаты) — "expense".
2. Дату, если названа относительно («сегодня»/«вчера»), пересчитай от сегодняшней; если не названа вообще — используй сегодняшнюю.
3. Для intent="expense" подбери наиболее подходящую категорию из списка (categoryId); если ни одна явно не подходит — categoryId: null и предложи короткое название в categoryName.
4. Если в тексте упомянуто имя человека (в любом падеже, с сокращениями) — попробуй сопоставить его ровно с одним сотрудником из списка и вернуть его employeeId. Если имя не упомянуто, слишком общее, или подходит нескольким сотрудникам сразу — employeeId: null. Для intent="advance" и "piece-payment" сотрудник почти всегда должен быть назван — без него зафиксировать выплату нельзя.`,
		messages: [{ role: 'user', content: transcript }],
	})

	if (!response.parsed_output) {
		throw new Error('Не удалось разобрать сообщение — попробуйте описать точнее')
	}

	return response.parsed_output
}
