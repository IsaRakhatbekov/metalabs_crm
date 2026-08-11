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
		/** Демо мультиролевого аккаунта (R1): директор может переключиться в кабинет ментора. */
		roles: ['director', 'mentor'],
		status: 'active',
		profileId: null,
		roleProfiles: { director: null, mentor: 'user-m1' },
	},
	{
		id: 'auth-manager',
		login: 'manager',
		password: '123456',
		fullName: 'Нурбек Алиев',
		phone: '+996700100002',
		role: 'manager',
		roles: ['manager'],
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
		roles: ['mentor'],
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
		roles: ['support'],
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
		roles: ['student'],
		status: 'active',
		profileId: 'user-st1',
	},
	{
		id: 'auth-smm1',
		login: 'aida.smm',
		password: '123456',
		fullName: 'Айда Бекова',
		phone: '+996700400001',
		role: 'marketing',
		roles: ['marketing'],
		status: 'active',
		profileId: null,
	},
]
