/** Публичное API сущности Раздел сотрудников. */

export type { CreateEmployeeSectionInput, EmployeeSectionFull } from './model/types'

export { createEmployeeSection, getEmployeeSections } from './api/employeeSectionApi'
export { employeeSectionsMock } from './api/mocks'
