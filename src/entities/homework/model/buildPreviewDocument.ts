import type { HomeworkCode } from './types'

/** Источник сообщений из превью — фильтр для postMessage на стороне слушателя. */
export const PREVIEW_MESSAGE_SOURCE = 'homework-preview'

/**
 * Собирает HTML/CSS/JS решения в один документ для sandbox-iframe.
 * JS выполняется внутри iframe (а не в основном потоке) — консоль
 * прокидывается наружу через postMessage.
 */
export function buildPreviewDocument(code: HomeworkCode): string {
	return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
body { margin: 16px; font-family: system-ui, sans-serif; color: #111; background: #fff; }
${code.css}
</style>
</head>
<body>
${code.html}
<script>
(function () {
  var send = function (level, args) {
    try {
      parent.postMessage({
        source: '${PREVIEW_MESSAGE_SOURCE}',
        level: level,
        args: args.map(function (value) {
          if (typeof value === 'string') return value
          try { return JSON.stringify(value) } catch (e) { return String(value) }
        })
      }, '*')
    } catch (e) {}
  }
  ;['log', 'info', 'warn', 'error'].forEach(function (level) {
    var original = console[level]
    console[level] = function () {
      send(level, Array.prototype.slice.call(arguments))
      original.apply(console, arguments)
    }
  })
  window.addEventListener('error', function (event) {
    send('error', [event.message])
  })
})()
</script>
<script>
${code.js}
</script>
</body>
</html>`
}
