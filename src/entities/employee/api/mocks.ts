import type { EmployeeFull } from '../model/types'

/** Id совпадают с group.mentor / group.support в entities/group/api/mocks */
export const employeesMock: EmployeeFull[] = [
	{
		id: 'user-m1',
		fullName: 'Айбек Токтосунов',
		phone: '+996700200001',
		login: 'aibek.toktosunov',
		role: 'mentor',
		status: 'active',
	},
	{
		id: 'user-m2',
		fullName: 'Эрлан Жумабеков',
		phone: '+996700200002',
		login: 'erlan.zhumabekov',
		role: 'mentor',
		status: 'active',
	},
	{
		id: 'user-m3',
		fullName: 'Сара Абдылдаева',
		phone: '+996700200003',
		login: 'sara.abdyldaeva',
		role: 'mentor',
		status: 'active',
	},
	{
		id: 'user-s1',
		fullName: 'Алина Ким',
		phone: '+996700200101',
		login: 'alina.kim',
		role: 'support',
		status: 'active',
	},
	{
		id: 'user-s2',
		fullName: 'Мария Иванова',
		phone: '+996700200102',
		login: 'maria.ivanova',
		role: 'support',
		status: 'active',
	},
]
