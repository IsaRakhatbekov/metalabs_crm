import type { GroupStatus } from '@/entities/group'

export type EmployeeRole = 'mentor' | 'support' | 'manager'

export type EmployeeStatus = 'active' | 'archived'

/**
 * Уровень доступа менеджера. 'restricted' — не может удалять записи (студентов,
 * группы) и менять финансовые условия (план оплаты, скидка, отсрочка), но может
 * фиксировать факт оплаты — это его повседневная работа. Не имеет смысла для
 * mentor/support — поле общее для простоты (как filterSection), реально
 * используется только когда role === 'manager'.
 */
export type EmployeeAccessLevel = 'full' | 'restricted'

/**
 * Раздел фильтра на странице сотрудников.
 * `all` — псевдо-раздел «без раздела», виден только во «Все».
 * `mentor-support` — системный раздел с особым видом (пары ментор+саппорт по группам).
 * Остальные значения — id из entities/employee-section; директор может создавать свои.
 */
export type EmployeeFilterSection = string

/** Запись об изменении оклада */
export type SalaryChange = {
	id: string
	amount: number
	/** YYYY-MM-DD */
	changedAt: string
	note?: string
}

/** Откуда пришла запись — вручную в кабинете или от Telegram-бота. */
export type AdvanceSource = 'manual' | 'telegram'

/** Запись аванса */
export type AdvanceRecord = {
	id: string
	amount: number
	/** YYYY-MM-DD */
	issuedAt: string
	note?: string
	source: AdvanceSource
}

/**
 * Как считается оклад сотрудника:
 * - 'lesson' — по урокам (ментор/саппорт): ставка = оклад ÷ уроков в месяц по факт. группам
 * - 'workday' — по рабочим дням (менеджер и обычные должности): ставка = оклад ÷ workNormDays
 * - 'piece' — сдельная оплата (например видеограф за ролик): фиксированного оклада нет,
 *   сумма к выплате копится из pieceWorkPayments
 */
export type SalaryType = 'lesson' | 'workday' | 'piece'

/** Откуда пришла сдельная выплата — вручную в кабинете или от Telegram-бота. */
export type PieceWorkPaymentSource = 'manual' | 'telegram'

/** Разовая сдельная выплата — оплата за конкретно сделанную работу, не аванс. */
export type PieceWorkPaymentRecord = {
	id: string
	amount: number
	/** YYYY-MM-DD */
	paidAt: string
	note?: string
	source: PieceWorkPaymentSource
}

export type PlanStatus = 'active' | 'fulfilled'

/**
 * Одна зафиксированная единица прогресса по плану (например, «записался
 * студент»). Прогресс плана = количество записей без revokedAt, не отдельное
 * редактируемое число — так не рассинхронится со счётчиком.
 */
export type EmployeePlanProgressRecord = {
	id: string
	/** Необязательно — например, имя записавшегося студента */
	note?: string
	/** YYYY-MM-DD */
	loggedAt: string
	loggedBy: string
	/** Заполнено, если запись откатили (например, студент отчислился) */
	revokedAt?: string
	/** Причина отката — обязательна при откате */
	revokedReason?: string
}

/** План с премией, который директор ставит сотруднику (пока только менеджеру). */
export type EmployeePlan = {
	id: string
	title: string
	targetValue: number
	description?: string
	bonusAmount: number
	/** YYYY-MM-DD — дедлайн выполнения плана */
	deadline: string
	status: PlanStatus
	/** YYYY-MM-DD */
	createdAt: string
	/** YYYY-MM-DD, есть только у выполненных */
	fulfilledAt?: string
	progress: EmployeePlanProgressRecord[]
}

/** Полная модель сотрудника. Группы не храним — считаются из group.mentor / group.support. */
export type EmployeeFull = {
	id: string
	fullName: string
	phone: string
	/** Пусто, если кабинет не нужен (должность без входа). */
	login: string
	role: EmployeeRole
	/** Ссылка на должность из справочника */
	positionId: string
	status: EmployeeStatus
	accessLevel: EmployeeAccessLevel
	salaryType: SalaryType
	/** Месячный оклад, сом. null — только для salaryType === 'piece', там оклада нет. */
	salary: number | null
	salaryHistory: SalaryChange[]
	/** Норма рабочих дней в месяц — только для salaryType === 'workday', для расчёта ставки за день. */
	workNormDays: number | null
	advances: AdvanceRecord[]
	pieceWorkPayments: PieceWorkPaymentRecord[]
	plans: EmployeePlan[]
	filterSection: EmployeeFilterSection
}

export type CreateEmployeeInput = Omit<
	EmployeeFull,
	'id' | 'salaryHistory' | 'advances' | 'plans' | 'pieceWorkPayments'
> & {
	/**
	 * Только если у должности есть кабинет (ментор/саппорт/менеджер).
	 * Без пароля аккаунт не создаётся.
	 */
	password?: string
	salaryHistory?: SalaryChange[]
	advances?: AdvanceRecord[]
	pieceWorkPayments?: PieceWorkPaymentRecord[]
	plans?: EmployeePlan[]
}

export type UpdateEmployeeInput = Partial<Omit<EmployeeFull, 'id'>>

/** Срез группы для карточки сотрудника — собирается на странице из entities/group */
export type EmployeeGroupInfo = {
	id: string
	name: string
	time: string
	status: GroupStatus
	progress: number
}
