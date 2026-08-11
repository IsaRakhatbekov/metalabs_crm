import type { SVGProps } from 'react'

export type IconProps = SVGProps<SVGSVGElement> & {
	size?: number
}

export function OverviewIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M19 13H5C3.9 13 3 13.9 3 15V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V15C21 13.9 20.1 13 19 13ZM19 19H5V15H19V19Z'
				fill='currentColor'
			/>
			<path
				d='M19 3H5C3.9 3 3 3.9 3 5V9C3 10.1 3.9 11 5 11H19C20.1 11 21 10.1 21 9V5C21 3.9 20.1 3 19 3ZM19 9H5V5H19V9Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function LessonIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM13 17H8C7.45 17 7 16.55 7 16C7 15.45 7.45 15 8 15H13C13.55 15 14 15.45 14 16C14 16.55 13.55 17 13 17ZM16 13H8C7.45 13 7 12.55 7 12C7 11.45 7.45 11 8 11H16C16.55 11 17 11.45 17 12C17 12.55 16.55 13 16 13ZM16 9H8C7.45 9 7 8.55 7 8C7 7.45 7.45 7 8 7H16C16.55 7 17 7.45 17 8C17 8.55 16.55 9 16 9Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function PortfolioIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M20 6.5H17V4.5C17 3.39 16.11 2.5 15 2.5H9C7.89 2.5 7 3.39 7 4.5V6.5H4C2.89 6.5 2 7.39 2 8.5V19.5C2 20.61 2.89 21.5 4 21.5H20C21.11 21.5 22 20.61 22 19.5V8.5C22 7.39 21.11 6.5 20 6.5ZM9 4.5H15V6.5H9V4.5ZM20 19.5H4V17.5H20V19.5ZM20 14.5H4V9.5C4 8.95 4.45 8.5 5 8.5H7V9.5C7 10.05 7.45 10.5 8 10.5C8.55 10.5 9 10.05 9 9.5V8.5H15V9.5C15 10.05 15.45 10.5 16 10.5C16.55 10.5 17 10.05 17 9.5V8.5H19C19.55 8.5 20 8.95 20 9.5V14.5Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function AttendanceIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M19 4H14.82C14.4 2.84 13.3 2 12 2C10.7 2 9.6 2.84 9.18 4H5C3.9 4 3 4.9 3 6V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V6C21 4.9 20.1 4 19 4ZM12 4C12.55 4 13 4.45 13 5C13 5.55 12.55 6 12 6C11.45 6 11 5.55 11 5C11 4.45 11.45 4 12 4ZM9.29 17.29L6.7 14.7C6.31 14.31 6.31 13.68 6.7 13.29C7.09 12.9 7.72 12.9 8.11 13.29L10 15.17L15.88 9.29C16.27 8.9 16.9 8.9 17.29 9.29C17.68 9.68 17.68 10.31 17.29 10.7L10.7 17.29C10.32 17.68 9.68 17.68 9.29 17.29Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function ReportsIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19V5C21 3.9 20.1 3 19 3ZM8 17C7.45 17 7 16.55 7 16V11C7 10.45 7.45 10 8 10C8.55 10 9 10.45 9 11V16C9 16.55 8.55 17 8 17ZM12 17C11.45 17 11 16.55 11 16V8C11 7.45 11.45 7 12 7C12.55 7 13 7.45 13 8V16C13 16.55 12.55 17 12 17ZM16 17C15.45 17 15 16.55 15 16V14C15 13.45 15.45 13 16 13C16.55 13 17 13.45 17 14V16C17 16.55 16.55 17 16 17Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function SettingsIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M20 15.3099L22.6 12.7099C22.99 12.3199 22.99 11.6899 22.6 11.2999L20 8.68992V4.99992C20 4.44992 19.55 3.99992 19 3.99992H15.31L12.71 1.39992C12.32 1.00992 11.69 1.00992 11.3 1.39992L8.69 3.99992H5C4.45 3.99992 4 4.44992 4 4.99992V8.68992L1.4 11.2899C1.01 11.6799 1.01 12.3099 1.4 12.6999L4 15.2999V18.9999C4 19.5499 4.45 19.9999 5 19.9999H8.69L11.29 22.5999C11.68 22.9899 12.31 22.9899 12.7 22.5999L15.3 19.9999H19C19.55 19.9999 20 19.5499 20 18.9999V15.3099ZM12 17.9999C8.69 17.9999 6 15.3099 6 11.9999C6 8.68992 8.69 5.99992 12 5.99992C15.31 5.99992 18 8.68992 18 11.9999C18 15.3099 15.31 17.9999 12 17.9999Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function EmployeesIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M16 11C17.66 11 18.99 9.66 18.99 8C18.99 6.34 17.66 5 16 5C14.34 5 13 6.34 13 8C13 9.66 14.34 11 16 11ZM8 11C9.66 11 10.99 9.66 10.99 8C10.99 6.34 9.66 5 8 5C6.34 5 5 6.34 5 8C5 9.66 6.34 11 8 11ZM8 13C5.67 13 1 14.17 1 16.5V18C1 18.55 1.45 19 2 19H14C14.55 19 15 18.55 15 18V16.5C15 14.17 10.33 13 8 13ZM16 13C15.71 13 15.38 13.02 15.03 13.05C15.05 13.06 15.06 13.08 15.07 13.09C16.21 13.92 17 15.03 17 16.5V18C17 18.35 16.93 18.69 16.82 19H22C22.55 19 23 18.55 23 18V16.5C23 14.17 18.33 13 16 13Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function PaymentIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M9.5 16V8C9.5 6.9 10.39 6 11.5 6H20.5V5C20.5 3.9 19.6 3 18.5 3H4.5C3.39 3 2.5 3.9 2.5 5V19C2.5 20.1 3.39 21 4.5 21H18.5C19.6 21 20.5 20.1 20.5 19V18H11.5C10.39 18 9.5 17.1 9.5 16ZM12.5 8C11.95 8 11.5 8.45 11.5 9V15C11.5 15.55 11.95 16 12.5 16H21.5V8H12.5ZM15.5 13.5C14.67 13.5 14 12.83 14 12C14 11.17 14.67 10.5 15.5 10.5C16.33 10.5 17 11.17 17 12C17 12.83 16.33 13.5 15.5 13.5Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function ExpenseIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M20 6H4C2.9 6 2 6.9 2 8V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.9 21.1 6 20 6ZM20 18H4V8H20V18Z'
				fill='currentColor'
			/>
			<path
				d='M7 3H17C17.55 3 18 3.45 18 4C18 4.55 17.55 5 17 5H7C6.45 5 6 4.55 6 4C6 3.45 6.45 3 7 3Z'
				fill='currentColor'
			/>
			<path
				d='M14 13C14 14.1 13.1 15 12 15C10.9 15 10 14.1 10 13C10 11.9 10.9 11 12 11C13.1 11 14 11.9 14 13Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function CalendarIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M20 3H19V2C19 1.45 18.55 1 18 1C17.45 1 17 1.45 17 2V3H7V2C7 1.45 6.55 1 6 1C5.45 1 5 1.45 5 2V3H4C2.9 3 2 3.9 2 5V21C2 22.1 2.9 23 4 23H20C21.1 23 22 22.1 22 21V5C22 3.9 21.1 3 20 3ZM19 21H5C4.45 21 4 20.55 4 20V8H20V20C20 20.55 19.55 21 19 21Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function FolderIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M9.17 6L11.17 8H20V18H4V6H9.17ZM10 4H4C2.9 4 2.01 4.9 2.01 6L2 18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.9 21.1 6 20 6H12L10 4Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function PhoneIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M6.54 5C6.6 5.89 6.75 6.76 6.99 7.59L5.79 8.79C5.38 7.59 5.12 6.32 5.03 5H6.54ZM16.4 17.02C17.25 17.26 18.12 17.41 19 17.47V18.96C17.68 18.87 16.41 18.61 15.2 18.21L16.4 17.02ZM7.5 3H4C3.45 3 3 3.45 3 4C3 13.39 10.61 21 20 21C20.55 21 21 20.55 21 20V16.51C21 15.96 20.55 15.51 20 15.51C18.76 15.51 17.55 15.31 16.43 14.94C16.33 14.9 16.22 14.89 16.12 14.89C15.86 14.89 15.61 14.99 15.41 15.18L13.21 17.38C10.38 15.93 8.06 13.62 6.62 10.79L8.82 8.59C9.1 8.31 9.18 7.92 9.07 7.57C8.7 6.45 8.5 5.25 8.5 4C8.5 3.45 8.05 3 7.5 3Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function EmailIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M22 6C22 4.9 21.1 4 20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6ZM20 6L12 11L4 6H20ZM20 18H4V8L12 13L20 8V18Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function TrashIcon({ size = 18, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M6 19C6 20.1 6.9 21 8 21H16C17.1 21 18 20.1 18 19V9C18 7.9 17.1 7 16 7H8C6.9 7 6 7.9 6 9V19ZM18 4H15.5L14.79 3.29C14.61 3.11 14.35 3 14.09 3H9.91C9.65 3 9.39 3.11 9.21 3.29L8.5 4H6C5.45 4 5 4.45 5 5C5 5.55 5.45 6 6 6H18C18.55 6 19 5.55 19 5C19 4.45 18.55 4 18 4Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function EditIcon({ size = 18, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M20 23.0015H4C2.9 23.0015 2 22.1015 2 21.0015C2 19.9015 2.9 19.0015 4 19.0015H20C21.1 19.0015 22 19.9015 22 21.0015C22 22.1015 21.1 23.0015 20 23.0015ZM13.06 4.19152L16.81 7.94152L8.04 16.7115C7.86 16.9015 7.6 17.0015 7.34 17.0015H5C4.45 17.0015 4 16.5515 4 16.0015V13.6615C4 13.3915 4.11 13.1415 4.29 12.9515L13.06 4.19152ZM17.88 6.87152L14.13 3.12152L15.96 1.29152C16.35 0.901523 16.98 0.901523 17.37 1.29152L19.71 3.63152C20.1 4.02152 20.1 4.65152 19.71 5.04152L17.88 6.87152Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function LogoutIcon({ size = 18, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 18 18'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M17 16H16V2C16 0.9 15.1 0 14 0H4C2.9 0 2 0.9 2 2V16H1C0.45 16 0 16.45 0 17C0 17.55 0.45 18 1 18H17C17.55 18 18 17.55 18 17C18 16.45 17.55 16 17 16ZM11 10C10.45 10 10 9.55 10 9C10 8.45 10.45 8 11 8C11.55 8 12 8.45 12 9C12 9.55 11.55 10 11 10Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function PersonIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M14 7H10C8.9 7 8 7.9 8 9V14C8 14.55 8.45 15 9 15H10V21C10 21.55 10.45 22 11 22H13C13.55 22 14 21.55 14 21V15H15C15.55 15 16 14.55 16 14V9C16 7.9 15.1 7 14 7Z'
				fill='currentColor'
			/>
			<path
				d='M12 6C13.1046 6 14 5.10457 14 4C14 2.89543 13.1046 2 12 2C10.8954 2 10 2.89543 10 4C10 5.10457 10.8954 6 12 6Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function GridViewIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M9 3H5C3.9 3 3 3.9 3 5V9C3 10.1 3.9 11 5 11H9C10.1 11 11 10.1 11 9V5C11 3.9 10.1 3 9 3ZM9 9H5V5H9V9ZM19 3H15C13.9 3 13 3.9 13 5V9C13 10.1 13.9 11 15 11H19C20.1 11 21 10.1 21 9V5C21 3.9 20.1 3 19 3ZM19 9H15V5H19V9ZM9 13H5C3.9 13 3 13.9 3 15V19C3 20.1 3.9 21 5 21H9C10.1 21 11 20.1 11 19V15C11 13.9 10.1 13 9 13ZM9 19H5V15H9V19ZM19 13H15C13.9 13 13 13.9 13 15V19C13 20.1 13.9 21 15 21H19C20.1 21 21 20.1 21 19V15C21 13.9 20.1 13 19 13ZM19 19H15V15H19V19Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function ListViewIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M4 6C4 5.44772 4.44772 5 5 5H19C19.5523 5 20 5.44772 20 6C20 6.55228 19.5523 7 19 7H5C4.44772 7 4 6.55228 4 6ZM4 12C4 11.4477 4.44772 11 5 11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H5C4.44772 13 4 12.5523 4 12ZM5 17C4.44772 17 4 17.4477 4 18C4 18.5523 4.44772 19 5 19H19C19.5523 19 20 18.5523 20 18C20 17.4477 19.5523 17 19 17H5Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function SunIcon({ size = 18, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M12 17C14.7614 17 17 14.7614 17 12C17 9.23858 14.7614 7 12 7C9.23858 7 7 9.23858 7 12C7 14.7614 9.23858 17 12 17Z'
				fill='currentColor'
			/>
			<path
				d='M12 4C11.45 4 11 3.55 11 3V1.5C11 0.95 11.45 0.5 12 0.5C12.55 0.5 13 0.95 13 1.5V3C13 3.55 12.55 4 12 4ZM12 23.5C11.45 23.5 11 23.05 11 22.5V21C11 20.45 11.45 20 12 20C12.55 20 13 20.45 13 21V22.5C13 23.05 12.55 23.5 12 23.5ZM21 13H22.5C23.05 13 23.5 12.55 23.5 12C23.5 11.45 23.05 11 22.5 11H21C20.45 11 20 11.45 20 12C20 12.55 20.45 13 21 13ZM1.5 13H3C3.55 13 4 12.55 4 12C4 11.45 3.55 11 3 11H1.5C0.95 11 0.5 11.45 0.5 12C0.5 12.55 0.95 13 1.5 13ZM18.36 6.34C18.06 6.34 17.77 6.22 17.55 6L16.49 4.94C16.05 4.5 16.05 3.86 16.49 3.42C16.93 2.98 17.57 2.98 18.01 3.42L19.07 4.48C19.51 4.92 19.51 5.56 19.07 6C18.85 6.22 18.6 6.34 18.36 6.34ZM4.93 19.77C4.63 19.77 4.34 19.65 4.12 19.43C3.68 18.99 3.68 18.35 4.12 17.91L5.18 16.85C5.62 16.41 6.26 16.41 6.7 16.85C7.14 17.29 7.14 17.93 6.7 18.37L5.64 19.43C5.42 19.65 5.17 19.77 4.93 19.77ZM19.07 19.77C18.79 19.77 18.54 19.65 18.32 19.43L17.26 18.37C16.82 17.93 16.82 17.29 17.26 16.85C17.7 16.41 18.34 16.41 18.78 16.85L19.84 17.91C20.28 18.35 20.28 18.99 19.84 19.43C19.6 19.65 19.35 19.77 19.07 19.77ZM5.64 6.34C5.36 6.34 5.11 6.22 4.89 6C4.45 5.56 4.45 4.92 4.89 4.48L5.95 3.42C6.39 2.98 7.03 2.98 7.47 3.42C7.91 3.86 7.91 4.5 7.47 4.94L6.41 6C6.19 6.22 5.92 6.34 5.64 6.34Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function PlusIcon({ size = 18, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M12 7C11.45 7 11 7.45 11 8V11H8C7.45 11 7 11.45 7 12C7 12.55 7.45 13 8 13H11V16C11 16.55 11.45 17 12 17C12.55 17 13 16.55 13 16V13H16C16.55 13 17 12.55 17 12C17 11.45 16.55 11 16 11H13V8C13 7.45 12.55 7 12 7ZM12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C7.59 20 4 16.41 4 12C4 7.59 7.59 4 12 4C16.41 4 20 7.59 20 12C20 16.41 16.41 20 12 20Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function AttentionIcon({ size = 18, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M12 7C12.55 7 13 7.45 13 8V12C13 12.55 12.55 13 12 13C11.45 13 11 12.55 11 12V8C11 7.45 11.45 7 12 7ZM11.99 2C6.47 2 2 6.48 2 12C2 17.52 6.47 22 11.99 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 11.99 2ZM12 20C7.58 20 4 16.42 4 12C4 7.58 7.58 4 12 4C16.42 4 20 7.58 20 12C20 16.42 16.42 20 12 20ZM13 17H11V15H13V17Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function DeadlineIcon({ size = 18, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M11.99 2C6.47 2 2 6.48 2 12C2 17.52 6.47 22 11.99 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 11.99 2ZM12 20C7.58 20 4 16.42 4 12C4 7.58 7.58 4 12 4C16.42 4 20 7.58 20 12C20 16.42 16.42 20 12 20ZM11.78 7H11.72C11.32 7 11 7.32 11 7.72V12.44C11 12.79 11.18 13.12 11.49 13.3L15.64 15.79C15.98 15.99 16.42 15.89 16.62 15.55C16.83 15.21 16.72 14.76 16.37 14.56L12.5 12.26V7.72C12.5 7.32 12.18 7 11.78 7Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function MoonIcon({ size = 18, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M12 3C7.03 3 3 7.03 3 12C3 16.97 7.03 21 12 21C16.97 21 21 16.97 21 12C21 11.54 20.96 11.08 20.9 10.64C19.92 12.01 18.32 12.9 16.5 12.9C13.5 12.9 11 10.4 11 7.4C11 5.58 11.89 3.98 13.26 3C12.84 2.94 12.42 3 12 3Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function CameraIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M9 2L7.17 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4H16.83L15 2H9ZM12 17.5C9.24 17.5 7 15.26 7 12.5C7 9.74 9.24 7.5 12 7.5C14.76 7.5 17 9.74 17 12.5C17 15.26 14.76 17.5 12 17.5ZM12 9.5C10.35 9.5 9 10.85 9 12.5C9 14.15 10.35 15.5 12 15.5C13.65 15.5 15 14.15 15 12.5C15 10.85 13.65 9.5 12 9.5Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function FeedbackIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M4 4H20C21.1 4 22 4.9 22 6V16C22 17.1 21.1 18 20 18H8L4 22V18C2.9 18 2 17.1 2 16V6C2 4.9 2.9 4 4 4Z'
				fill='currentColor'
			/>
		</svg>
	)
}

export function WhatsAppIcon({ size = 20, ...props }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox='0 0 24 24'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M17.47 14.38C17.19 14.24 15.78 13.55 15.53 13.46C15.28 13.37 15.09 13.32 14.91 13.6C14.73 13.87 14.2 14.5 14.03 14.68C13.87 14.86 13.71 14.89 13.43 14.75C13.15 14.61 12.23 14.31 11.14 13.34C10.29 12.58 9.72 11.64 9.56 11.36C9.4 11.09 9.54 10.94 9.68 10.8C9.8 10.68 9.96 10.48 10.1 10.32C10.24 10.16 10.29 10.05 10.38 9.87C10.47 9.68 10.43 9.52 10.36 9.38C10.29 9.25 9.72 7.83 9.49 7.26C9.26 6.71 9.03 6.78 8.86 6.77C8.7 6.76 8.51 6.76 8.32 6.76C8.14 6.76 7.83 6.83 7.58 7.1C7.33 7.38 6.62 8.04 6.62 9.46C6.62 10.88 7.6 12.25 7.74 12.44C7.88 12.62 9.71 15.46 12.52 16.71C13.19 17.01 13.71 17.18 14.12 17.31C14.79 17.53 15.4 17.5 15.88 17.42C16.42 17.34 17.53 16.75 17.76 16.09C17.99 15.44 17.99 14.88 17.92 14.76C17.85 14.65 17.65 14.58 17.47 14.38Z'
				fill='currentColor'
			/>
			<path
				d='M12.04 2C6.58 2 2.13 6.44 2.13 11.91C2.13 13.66 2.59 15.36 3.46 16.86L2.05 22L7.31 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.39 21.95 11.92C21.95 9.26 20.91 6.77 19.02 4.9C17.15 3.01 14.66 2 12.04 2ZM12.04 20.15C10.56 20.15 9.11 19.75 7.84 19L7.54 18.82L4.43 19.64L5.27 16.61L5.07 16.29C4.24 15 3.8 13.47 3.8 11.91C3.8 7.37 7.5 3.67 12.05 3.67C14.25 3.67 16.32 4.53 17.87 6.08C19.42 7.64 20.28 9.7 20.28 11.92C20.27 16.46 16.57 20.15 12.04 20.15Z'
				fill='currentColor'
			/>
		</svg>
	)
}
