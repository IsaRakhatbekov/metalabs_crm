/**
 * Дедупликация уведомлений «сотрудник не пришёл» — best-effort, живёт в памяти
 * процесса (сбрасывается при перезапуске dev-сервера). Настоящая дедупликация
 * + пуш ровно на 40-й минуте (а не только при заходе на отчёт) — задача для
 * реального бэкенда с кроном, см. project-metalabs-backend-dev-tasks.
 */

const notifiedKeys = new Set<string>()

export function missingCheckInKey(employeeId: string, lessonId: string, date: string): string {
	return `${employeeId}__${lessonId}__${date}`
}

export function wasMissingCheckInNotified(key: string): boolean {
	return notifiedKeys.has(key)
}

export function markMissingCheckInNotified(key: string): void {
	notifiedKeys.add(key)
}
