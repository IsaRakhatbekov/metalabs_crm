import type { GroupMember, UpdateGroupInput } from '@/entities/group'

export type GroupRole = 'mentor' | 'support'

export function buildGroupRolePatch(
	role: GroupRole,
	member: GroupMember,
): UpdateGroupInput {
	return role === 'mentor' ? { mentor: member } : { support: member }
}
