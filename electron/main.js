const { app, BrowserWindow, Menu, protocol, shell } = require('electron')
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

function createApplicationMenu() {
    const isMac = process.platform === 'darwin'
    const template = []

    if (isMac) {
        template.push({
            label: app.getName(),
            submenu: [
                { role: 'about' },
                { type: 'separator' },
                { role: 'services', submenu: [] },
                { type: 'separator' },
                { role: 'hide' },
                { role: 'hideOthers' },
                { role: 'unhide' },
                { type: 'separator' },
                { role: 'quit' }
            ]
        })
    }

    template.push(
        {
            label: 'File',
            submenu: [isMac ? { role: 'close' } : { role: 'quit' }]
        },
        {
            label: 'Edit',
            submenu: [
                { role: 'cut' },
                { role: 'copy' },
                { role: 'paste' },
                { role: 'selectAll' }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                {
                    label: 'Toggle Full Screen',
                    accelerator: isMac ? 'Control+Command+F' : 'F11',
                    click: (_menuItem, focusedWindow) => {
                        if (focusedWindow) {
                            focusedWindow.setFullScreen(!focusedWindow.isFullScreen())
                        }
                    }
                }
            ]
        },
        {
            label: 'Window',
            submenu: [
                { role: 'minimize' },
                { role: 'close' },
                ...(isMac ? [{ role: 'front' }] : [])
            ]
        }
    )

    Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function createWindow() {
    const window = new BrowserWindow({
        width: 1280,
        height: 900,
        minWidth: 800,
        minHeight: 600,
        icon: app.isPackaged
            ? path.join(process.resourcesPath, 'icon.ico')
            : path.join(APP_ROOT, 'build', 'icon.ico'),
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

    window.webContents.on('before-input-event', (event, input) => {
        if (input.type === 'keyDown' && input.key === 'Escape' && window.isFullScreen()) {
            window.setFullScreen(false)
            event.preventDefault()
        }
    })

    window.loadURL(APP_URL)
}

app.whenReady().then(() => {
    protocol.handle(APP_SCHEME, handleAppRequest)
    createApplicationMenu()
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
