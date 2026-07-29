/** Публичное API сущности Position (должность). */

export type {
	CreatePositionInput,
	PositionFull,
	PositionSystemRole,
} from './model/types'

export {
	createPosition,
	getPositionById,
	getPositions,
} from './api/positionApi'

export { positionsMock } from './api/mocks'
