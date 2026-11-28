const { app, BrowserWindow, protocol, shell } = require('electron')
const fs = require('node:fs/promises')
const path = require('node:path')

const APP_SCHEME = 'app'
const APP_HOST = 'bundle'
const APP_URL = `${APP_SCHEME}://${APP_HOST}/index.html`
const APP_ROOT = path.resolve(__dirname, '..')

protocol.registerSchemesAsPrivileged([
    {
        scheme: APP_SCHEME,
        privileges: {
            standard: true,
            secure: true,
            supportFetchAPI: true,
            corsEnabled: true
        }
    }
])

const contentTypes = new Map([
    ['.html', 'text/html; charset=utf-8'],
    ['.ico', 'image/x-icon'],
    ['.js', 'text/javascript; charset=utf-8'],
    ['.json', 'application/json; charset=utf-8'],
    ['.mjs', 'text/javascript; charset=utf-8'],
    ['.onnx', 'application/octet-stream'],
    ['.txt', 'text/plain; charset=utf-8'],
    ['.wasm', 'application/wasm']
])

function getAppFilePath(requestUrl) {
    const url = new URL(requestUrl)
    if (url.hostname !== APP_HOST) {
        return null
    }

    let pathname
    try {
        pathname = decodeURIComponent(url.pathname)
    } catch {
        return null
    }

    const filePath = path.resolve(APP_ROOT, `.${pathname}`)
    const relativePath = path.relative(APP_ROOT, filePath)
    if (relativePath === '..' || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) {
        return null
    }

    return filePath
}

async function handleAppRequest(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method not allowed', { status: 405 })
    }

    const filePath = getAppFilePath(request.url)
    if (!filePath) {
        return new Response('Not found', { status: 404 })
    }

    try {
        const content = await fs.readFile(filePath)
        const headers = {
            'Content-Type': contentTypes.get(path.extname(filePath).toLowerCase()) || 'application/octet-stream',
            'X-Content-Type-Options': 'nosniff'
        }
        return new Response(request.method === 'HEAD' ? null : content, { headers })
    } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'EISDIR') {
            return new Response('Not found', { status: 404 })
        }
        console.error(`Unable to load app resource: ${filePath}`, error)
        return new Response('Unable to load app resource', { status: 500 })
    }
}

function openExternalUrl(value) {
    try {
        const url = new URL(value)
        if (url.protocol === 'https:' || url.protocol === 'http:') {
            shell.openExternal(url.href).catch((error) => {
                console.error('Unable to open external URL', error)
            })
        }
    } catch (error) {
        console.error('Unable to open external URL', error)
    }
}

function createWindow() {
    const window = new BrowserWindow({
        width: 1280,
        height: 900,
        minWidth: 800,
        minHeight: 600,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    })

    window.webContents.setWindowOpenHandler(({ url }) => {
        openExternalUrl(url)
        return { action: 'deny' }
    })

    window.webContents.on('will-navigate', (event, url) => {
        let destination
        try {
            destination = new URL(url)
        } catch {
            event.preventDefault()
            return
        }

        if (destination.protocol === `${APP_SCHEME}:` && destination.hostname === APP_HOST) {
            return
        }

        event.preventDefault()
        openExternalUrl(url)
    })

    window.loadURL(APP_URL)
}

app.whenReady().then(() => {
    protocol.handle(APP_SCHEME, handleAppRequest)
    createWindow()

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow()
        }
    })
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})
