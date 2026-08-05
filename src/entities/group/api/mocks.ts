/** Моки групп, пока бэк не готов.
 * Аудитории:
 *   room-1 Ауд. 1 — Frontend JS-01 (Пн/Ср/Пт 18:00), Frontend React-04 (Вт/Чт/Сб 16:00)
 *   room-2 Ауд. 2 — Python PY-03 (Вт/Чт/Сб 10:00)
 *   room-3 Ауд. 3 — UX/UI Design-02 (Пн/Ср 14:00, completed)
 */

/**
 * Из конкретного модуля, а не из барреля entities/lesson: тот реэкспортирует
 * UI-компоненты (AttendanceHub, LessonCard) с .scss, что ломает импорт этого
 * файла из окружений без сборщика Next.js (например telegram-bot/).
 */
import { calcPlannedLessonsCount } from '@/entities/lesson/model/calcPlannedLessonsCount'
import type { GroupFull } from '../model/types'

export const groupsMock: GroupFull[] = [
	{
		id: 'group-1',
		name: 'Frontend JS-01',
		code: 'JS01K7',
		dates: {
			start: '2026-02-01',
			end: '2026-09-30',
		},
		status: 'active',
		mentor: { id: 'user-m1', name: 'Айбек Токтосунов' },
		support: { id: 'user-s1', name: 'Алина Ким' },
		students: [
			{ id: 'user-st1', name: 'Нурлан Асанов', status: 'active' },
			{ id: 'user-st2', name: 'Айгерим Бекова', status: 'active' },
			{ id: 'user-st3', name: 'Данияр Осмонов', status: 'active' },
			{ id: 'user-st10', name: 'Эльмира Жакшылыкова', status: 'active' },
			{ id: 'user-st11', name: 'Арсен Маматов', status: 'active' },
		],
		schedule: {
			days: ['mon', 'wed', 'fri'],
			time: '18:00-19:30',
		},
		plannedLessonsCount: calcPlannedLessonsCount(
			'2026-02-01',
			'2026-09-30',
			['mon', 'wed', 'fri'],
		),
		classroomId: 'room-1',
		format: 'offline',
		price: 15000,
	},
	{
		id: 'group-2',
		name: 'Python PY-03',
		code: 'PY03M2',
		dates: {
			start: '2026-07-01',
			end: '2026-12-15',
		},
		status: 'active',
		mentor: { id: 'user-m2', name: 'Эрлан Жумабеков' },
		support: { id: 'user-s2', name: 'Мария Иванова' },
		students: [
			{ id: 'user-st4', name: 'Бекзат Садыков', status: 'active' },
			{ id: 'user-st5', name: 'Жанна Турдубекова', status: 'active' },
			{ id: 'user-st12', name: 'Мира Кубанычбекова', status: 'active' },
			{ id: 'user-st13', name: 'Санжар Ибраимов', status: 'active' },
		],
		schedule: {
			days: ['tue', 'thu', 'sat'],
			time: '10:00-11:30',
		},
		plannedLessonsCount: calcPlannedLessonsCount(
			'2026-07-01',
			'2026-12-15',
			['tue', 'thu', 'sat'],
		),
		classroomId: 'room-2',
		format: 'offline',
		price: 12000,
	},
	{
		id: 'group-3',
		name: 'UX/UI Design-02',
		code: 'UX02R9',
		dates: {
			start: '2025-09-01',
			end: '2026-02-28',
		},
		status: 'completed',
		mentor: { id: 'user-m3', name: 'Сара Абдылдаева' },
		support: { id: 'user-s1', name: 'Алина Ким' },
		students: [
			{ id: 'user-st6', name: 'Тимур Каримов', status: 'active' },
			{ id: 'user-st7', name: 'Айнура Сейтбекова', status: 'active' },
			{ id: 'user-st8', name: 'Олег Смирнов', status: 'active' },
			{ id: 'user-st9', name: 'Камила Юсупова', status: 'active' },
			{ id: 'user-st14', name: 'Лейла Абдыразакова', status: 'active' },
			{ id: 'user-st15', name: 'Дастан Чолпонбаев', status: 'active' },
		],
		schedule: {
			days: ['mon', 'wed'],
			time: '14:00-15:30',
		},
		plannedLessonsCount: calcPlannedLessonsCount(
			'2025-09-01',
			'2026-02-28',
			['mon', 'wed'],
		),
		classroomId: 'room-3',
		format: 'offline',
		price: 18000,
	},
	{
		id: 'group-4',
		name: 'Frontend React-04',
		code: 'RE04N3',
		dates: {
			start: '2026-06-01',
			end: '2026-11-30',
		},
		status: 'active',
		mentor: { id: 'user-m1', name: 'Айбек Токтосунов' },
		support: { id: 'user-s1', name: 'Алина Ким' },
		students: [
			{ id: 'user-st16', name: 'Айзада Нурбекова', status: 'active' },
			{ id: 'user-st17', name: 'Максим Петров', status: 'active' },
			{ id: 'user-st18', name: 'Алина Садыкова', status: 'active' },
			{ id: 'user-st19', name: 'Эмир Токтогулов', status: 'active' },
		],
		schedule: {
			days: ['tue', 'thu', 'sat'],
			time: '16:00-17:30',
		},
		plannedLessonsCount: calcPlannedLessonsCount(
			'2026-06-01',
			'2026-11-30',
			['tue', 'thu', 'sat'],
		),
		classroomId: 'room-1',
		format: 'offline',
		price: 14000,
	},
]
