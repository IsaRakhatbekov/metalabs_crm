import type { EmployeeCheckInFull } from './types'

/** checkIns уже отсортированы новые→старые (см. employeeCheckInApi.ts) — первая
 * встреченная запись на lessonId побеждает, то есть самая свежая. */
export function buildLatestCheckInByLessonId(
	checkIns: EmployeeCheckInFull[],
): Record<string, EmployeeCheckInFull> {
	const result: Record<string, EmployeeCheckInFull> = {}
	for (const checkIn of checkIns) {
		if (!(checkIn.lessonId in result)) {
			result[checkIn.lessonId] = checkIn
		}
	}
	return result
}
