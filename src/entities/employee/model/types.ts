import type { GroupStatus } from '@/entities/group'

export type EmployeeRole = 'mentor' | 'support' | 'manager'

export type EmployeeStatus = 'active' | 'archived'

/**
 * Раздел фильтра на странице сотрудников.
 * `all` — только во «Все»; остальные — во «Все» и в своём разделе.
 */
export type EmployeeFilterSection =
	| 'all'
	| 'mentor-support'
	| 'managers'
	| 'other'

/** Запись об изменении оклада */
export type SalaryChange = {
	id: string
	amount: number
	/** YYYY-MM-DD */
	changedAt: string
	note?: string
}

/** Запись аванса */
export type AdvanceRecord = {
	id: string
	amount: number
	/** YYYY-MM-DD */
	issuedAt: string
	note?: string
}

export type PlanStatus = 'active' | 'fulfilled'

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
	/** Месячный оклад, сом */
	salary: number
	salaryHistory: SalaryChange[]
	advances: AdvanceRecord[]
	plans: EmployeePlan[]
	filterSection: EmployeeFilterSection
}

export type CreateEmployeeInput = Omit<
	EmployeeFull,
	'id' | 'salaryHistory' | 'advances' | 'plans'
> & {
	/**
	 * Только если у должности есть кабинет (ментор/саппорт/менеджер).
	 * Без пароля аккаунт не создаётся.
	 */
	password?: string
	salaryHistory?: SalaryChange[]
	advances?: AdvanceRecord[]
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
