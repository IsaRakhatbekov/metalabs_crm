/** Уровень риска по допуску: сколько из трёх показателей ниже порога. */

import type { AdmissionIndicators } from './calcAdmissionIndicators'

export type StudyRiskLevel = 'ok' | 'struggling' | 'critical'

/**
 * ok — все ≥ порога (допущен)
 * struggling — 1–2 показателя ниже порога (хромает)
 * critical — все 3 ниже порога (плохо)
 */
export function calcStudentStudyRisk(
	indicators: AdmissionIndicators,
): StudyRiskLevel {
	if (indicators.admitted) return 'ok'

	const belowCount = [
		indicators.attendancePercent,
		indicators.homeworkPercent,
		indicators.examPercent,
	].filter(value => value < indicators.threshold).length

	if (belowCount >= 3) return 'critical'
	return 'struggling'
}
