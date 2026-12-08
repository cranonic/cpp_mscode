// main.js — C/C++ extension (clangd)
// Native (Termux $PREFIX): clang + ndk-sysroot
// Alpine proot: clang + clang-extra-tools + musl-dev (no ndk-sysroot on Alpine)

import { window, lsp, commands } from '@mscode/api';

const CPP_LANGS = ['c', 'cpp'];

export function activate(context) {
    console.log('≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡ C/C++ ≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡');
    window.showInformationMessage('C/C++ Extension is now Active! Clangd is ready.');

    const registerCppLsp = () => {
        return lsp.registerServer(CPP_LANGS, {
            // Termux / native bionic
            packages: ['clang', 'ndk-sysroot', 'make'],
            // Alpine Linux (apk) — ndk-sysroot does NOT exist on Alpine
            prootPackages: [
                'clang',
                'clang-extra-tools',
                'make',
                'musl-dev',
                'linux-headers',
                'g++',
            ],
            // Works on both backends
            checkCmd:
                '(test -x "$PREFIX/bin/clangd" || command -v clangd >/dev/null 2>&1) && ' +
                '(test -d "$PREFIX/include" || test -d /usr/include)',
            serverCmd:
                'clangd --offset-encoding=utf-16 --background-index=false --clang-tidy=false ' +
                '--header-insertion=never --query-driver=**/clang* ' +
                '--enable-config',

            resolveOptions: function (settings) {
                return {
                    signatureHelp: settings['lsp.cpp.signatureHelp'] ?? true,
                    backgroundIndex: settings['lsp.cpp.clangdBackgroundIndex'] ?? false,
                    compileCommandsPath: settings['lsp.cpp.clangdCompileCommands'] ?? '',
                    fallbackFlags: [
                        '-fPIE',
                        '-I.',
                    ],
                };
            },
        });
    };

    const lspDisposable = registerCppLsp();
    if (lspDisposable && typeof lspDisposable.dispose === 'function') {
        context.subscriptions.push(lspDisposable);
    } else {
        context.subscriptions.push({
            dispose: () => lsp.unregisterServer(CPP_LANGS),
        });
    }

    const cppWhen =
        "activeTabType == 'code' && editorLangId == 'c' || " +
        "activeTabType == 'code' && editorLangId == 'cpp'";

    const statusBar = window.statusBar?.registerItem?.({
        id: 'cpp-lsp-status',
        alignment: 'right',
        priority: 90,
        icon: 'code',
        label: '{C++}',
        when: cppWhen,
        tooltip: 'C/C++ Language Server (clangd)',
        command: 'cpp.lspActions',
    });
    if (statusBar) context.subscriptions.push(statusBar);

    const langBadge = (langId) => (langId === 'c' ? 'C' : 'C++');

    const onLspStatusChanged = (ev) => {
        const detail = ev?.detail;
        if (!detail || !CPP_LANGS.includes(detail.languageId)) return;
        const badge = langBadge(detail.languageId);
        if (detail.state === 'starting') {
            statusBar?.update?.({
                label: `{${badge}} Starting…`,
                icon: 'sync',
                spin: true,
                color: undefined,
                tooltip: `Starting ${badge} Language Server…`,
            });
        } else if (detail.state === 'stopped') {
            statusBar?.update?.({
                label: `{${badge}} Off`,
                icon: 'debug-stop',
                spin: false,
                color: undefined,
                tooltip: `${badge} Language Server Stopped (Click for options)`,
            });
        } else if (detail.state === 'error') {
            statusBar?.update?.({
                label: `{${badge}} Error`,
                icon: 'error',
                spin: false,
                color: 'var(--ms-error, #f14c4c)',
                tooltip: detail.detail || `${badge} Language Server Error`,
            });
        } else {
            statusBar?.update?.({
                label: `{${badge}}`,
                icon: 'code',
                spin: false,
                color: undefined,
                tooltip: detail.detail || `${badge} Language Server Ready`,
            });
        }
    };

    if (typeof globalThis.window !== 'undefined' && typeof globalThis.window.addEventListener === 'function') {
        globalThis.window.addEventListener('ms-lsp-status-changed', onLspStatusChanged);
        context.subscriptions.push({
            dispose: () => globalThis.window.removeEventListener('ms-lsp-status-changed', onLspStatusChanged),
        });
    }

    const activeCppLang = () => {
        const id = window.activeTextEditor?.document?.languageId;
        return id === 'c' ? 'c' : 'cpp';
    };

    const startCmd = commands.registerCommand('cpp.startServer', async () => {
        const lang = activeCppLang();
        const reg = registerCppLsp();
        if (reg && typeof reg.dispose === 'function') context.subscriptions.push(reg);
        await lsp.startServer?.(lang);
        try {
            globalThis.window?.dispatchEvent?.(new CustomEvent('ms-lsp-start', { detail: { langs: CPP_LANGS } }));
        } catch {}
        window.showInformationMessage('C/C++ language server starting…');
    });

    const stopCmd = commands.registerCommand('cpp.stopServer', () => {
        for (const lang of CPP_LANGS) lsp.stopServer?.(lang);
        try {
            globalThis.window?.dispatchEvent?.(new CustomEvent('ms-lsp-stop', { detail: { langs: CPP_LANGS } }));
        } catch {}
        window.showInformationMessage('C/C++ language server stopped.');
    });

    const restartCmd = commands.registerCommand('cpp.restartServer', async () => {
        const lang = activeCppLang();
        try {
            for (const l of CPP_LANGS) lsp.stopServer?.(l);
            lsp.unregisterServer?.(CPP_LANGS);
        } catch {}
        const reg = registerCppLsp();
        if (reg && typeof reg.dispose === 'function') context.subscriptions.push(reg);
        await lsp.startServer?.(lang);
        try {
            globalThis.window?.dispatchEvent?.(new CustomEvent('ms-lsp-restart', { detail: { langs: CPP_LANGS } }));
        } catch {}
        window.showInformationMessage('C/C++ language server restarting…');
    });

    const lspActionsCmd = commands.registerCommand('cpp.lspActions', async () => {
        const picked = await window.showQuickPick?.(
            [
                { id: 'restart', label: 'Restart Clangd Server', leftIcon: 'refresh', description: 'Restart C/C++ language server' },
                { id: 'start', label: 'Start Clangd Server', leftIcon: 'play', description: 'Start or resume C/C++ language server' },
                { id: 'stop', label: 'Stop Clangd Server', leftIcon: 'debug-stop', description: 'Stop active C/C++ language server' },
            ],
            { placeHolder: 'C/C++ Language Server (clangd)' },
        );
        if (!picked) return;
        const cmdMap = {
            restart: 'cpp.restartServer',
            start: 'cpp.startServer',
            stop: 'cpp.stopServer',
        };
        const cmdId = cmdMap[picked.id];
        if (cmdId) void commands.executeCommand(cmdId);
    });

    context.subscriptions.push(startCmd, stopCmd, restartCmd, lspActionsCmd);

    console.log('[Extension: C/C++] Initialization Complete.');
}

export function deactivate() {
    window.showInformationMessage('C/C++ Extension deactivated.');
    console.log('[Extension: C/C++] Shutting down.');
}
