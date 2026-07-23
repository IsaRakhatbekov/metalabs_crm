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
			height={Math.round((size * 17) / 20)}
			viewBox='0 0 20 17'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden
			{...props}
		>
			<path
				d='M18.8725 3.75C18.4825 3.36 17.8625 3.36 17.4725 3.75L16.5825 4.63L16.6125 4.07L13.1525 0.59C12.7725 0.21 12.2625 0 11.7325 0H7.43255C6.90255 0 6.39255 0.21 6.01255 0.59L2.55255 4.07L2.58255 4.57L1.69255 3.7C1.30255 3.32 0.682548 3.32 0.302548 3.71L0.282548 3.73C-0.0974519 4.12 -0.0974519 4.75 0.302548 5.13L2.24255 7H16.9325L18.8525 5.16C19.2525 4.78 19.2625 4.14 18.8725 3.75Z'
				fill='currentColor'
			/>
			<path
				d='M3.37255 15.15C3.45255 16.19 4.32255 17 5.37255 17H13.8025C14.8525 17 15.7225 16.19 15.7925 15.15L16.2825 8.55H2.88255L3.37255 15.15Z'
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
