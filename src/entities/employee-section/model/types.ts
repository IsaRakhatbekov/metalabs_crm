/** Раздел-фильтр сотрудников (справочник для дропдауна). Директор может добавлять свои. */

export type EmployeeSectionFull = {
	id: string
	name: string
}

export type CreateEmployeeSectionInput = {
	name: string
}
