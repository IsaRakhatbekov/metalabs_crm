/**
 * Настоящий PDF договора, без диалога печати браузера — Chrome сам добавляет
 * в печать дату/URL/номер страницы, это не убрать через CSS сайта. Headless-браузер
 * рендерит ту же страницу печати и экспортирует её в PDF напрямую, без этой рамки.
 */

import { readFile } from 'node:fs/promises'
import { NextResponse } from 'next/server'
import puppeteer from 'puppeteer-core'
import { getCurrentUser } from '@/features/auth'
import { SESSION_COOKIE } from '@/shared/lib/session/session'

const CHROME_PATHS = [
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium-browser',
]

async function findChromeExecutable(): Promise<string> {
	for (const path of CHROME_PATHS) {
		try {
			await readFile(path)
			return path
		} catch {
			continue
		}
	}
	throw new Error('Chrome executable not found')
}

type RouteParams = {
	params: Promise<{ id: string }>
}

export async function GET(request: Request, { params }: RouteParams) {
	const { id } = await params
	const user = await getCurrentUser()

	if (!user || (user.role !== 'director' && user.role !== 'manager')) {
		return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
	}

	const sessionCookie = request.headers.get('cookie')?.match(/ml_session=([^;]+)/)?.[1]
	if (!sessionCookie) {
		return NextResponse.json({ error: 'Нет сессии' }, { status: 401 })
	}

	const origin = new URL(request.url).origin
	const executablePath = await findChromeExecutable()

	const browser = await puppeteer.launch({ executablePath, headless: true })
	try {
		const page = await browser.newPage()
		await page.setCookie({
			name: SESSION_COOKIE,
			value: sessionCookie,
			domain: 'localhost',
			path: '/',
		})
		const pageResponse = await page.goto(`${origin}/manager/contracts/${id}`, {
			waitUntil: 'networkidle0',
		})
		if (!pageResponse || !pageResponse.ok()) {
			return NextResponse.json({ error: 'Договор не найден' }, { status: 404 })
		}

		const pdf = await page.pdf({
			printBackground: true,
			preferCSSPageSize: true,
			displayHeaderFooter: false,
		})

		return new NextResponse(Buffer.from(pdf), {
			headers: {
				'Content-Type': 'application/pdf',
				'Content-Disposition': `attachment; filename="dogovor-${id}.pdf"`,
			},
		})
	} finally {
		await browser.close()
	}
}
