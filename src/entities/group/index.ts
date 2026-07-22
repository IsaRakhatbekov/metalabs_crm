export type {
	CreateGroupInput,
	GroupDates,
	GroupFull,
	GroupMember,
	GroupSchedule,
	GroupStatus,
	StudentGroupView,
	UpdateGroupInput,
} from './model/types'

export {
	GROUP_STATUS_LABEL,
	GROUP_STATUS_OPTIONS,
} from './model/groupStatus'

export {
	createGroup,
	deleteGroup,
	getGroupById,
	getGroups,
	updateGroup,
} from './api/groupApi'
export type { GetGroupsParams } from './api/groupApi'
export { deleteGroupAction } from './api/deleteGroupAction'
export { groupsMock } from './api/mocks'
export { calcGroupEndDate } from './model/calcGroupEndDate'
export { generateGroupCode } from './model/generateGroupCode'
export { calcGroupStats } from './model/calcGroupStats'
export type {
	GroupMonthLessonPoint,
	GroupStats,
} from './model/calcGroupStats'
export { buildGroupStudentRows } from './model/buildGroupStudentRows'
export type { GroupStudentRow } from './model/buildGroupStudentRows'
export {
	formatGroupDisplayDate,
	formatGroupScheduleDays,
	GROUP_DAY_LABEL,
} from './model/formatGroupDisplay'
export { GroupCard } from './ui/GroupCard'
export { GroupStatusBadge } from './ui/GroupStatusBadge'
export {
	GroupDetailView,
	GroupMonthCharts,
	GroupStudentsTable,
} from './ui/GroupDetail'
export type { GroupDetailViewProps } from './ui/GroupDetail'
