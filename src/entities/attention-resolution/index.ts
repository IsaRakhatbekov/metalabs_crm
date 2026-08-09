export type {
	AttentionResolutionFull,
	CreateAttentionResolutionInput,
} from './model/types'

export type { GetAttentionResolutionsParams } from './api/attentionResolutionApi'
export {
	createAttentionResolution,
	getAttentionResolutions,
	getLatestAttentionResolution,
} from './api/attentionResolutionApi'
