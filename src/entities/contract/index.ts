/** Публичное API сущности Договор. */

export type {
	ContractFull,
	ContractStatus,
	CreateContractInput,
	UpdateContractInput,
} from './model/types'
export { numberToWordsRu } from './model/numberToWordsRu'
export { validatePassportPhotoDataUrl } from './model/validatePassportPhotoDataUrl'

export {
	getContractById,
	getContractByStudentId,
	getContracts,
} from './api/contractApi'
export type { GetContractsParams } from './api/contractApi'
export { saveContractAction } from './api/saveContractAction'
export type {
	SaveContractInput,
	SaveContractResult,
} from './api/saveContractAction'
export { extractPassportDataAction } from './api/extractPassportDataAction'
export type {
	ExtractPassportDataResult,
	PassportExtraction,
} from './api/extractPassportDataAction'

export { ContractForm } from './ui/ContractForm'
export { ContractPrintView } from './ui/ContractPrintView'
