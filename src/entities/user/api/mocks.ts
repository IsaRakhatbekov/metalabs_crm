import type { AuthUser } from '../model/types'

/**
 * Сиды совпадают с CURRENT_* в кабинетах и моками student/employee.
 * Пароль для всех демо: 123456
 */
export const usersMock: AuthUser[] = [
	{
		id: 'auth-director',
		login: 'director',
		password: '123456',
		fullName: 'Айгуль Сатарова',
		phone: '+996700100001',
		role: 'director',
		status: 'active',
		profileId: null,
	},
	{
		id: 'auth-manager',
		login: 'manager',
		password: '123456',
		fullName: 'Нурбек Алиев',
		phone: '+996700100002',
		role: 'manager',
		status: 'active',
		profileId: 'user-mgr1',
	},
	{
		id: 'auth-m1',
		login: 'aibek.toktosunov',
		password: '123456',
		fullName: 'Айбек Токтосунов',
		phone: '+996700200001',
		role: 'mentor',
		status: 'active',
		profileId: 'user-m1',
	},
	{
		id: 'auth-s1',
		login: 'alina.kim',
		password: '123456',
		fullName: 'Алина Ким',
		phone: '+996700200101',
		role: 'support',
		status: 'active',
		profileId: 'user-s1',
	},
	{
		id: 'auth-st1',
		login: 'nurlan.asanov',
		password: '123456',
		fullName: 'Нурлан Асанов',
		phone: '+996700300001',
		role: 'student',
		status: 'active',
		profileId: 'user-st1',
	},
]
