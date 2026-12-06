// main.js — C/C++ extension (clangd)
// Native (Termux $PREFIX): clang + ndk-sysroot
// Alpine proot: clang + clang-extra-tools + musl-dev (no ndk-sysroot on Alpine)

import { window, lsp } from '@mscode/api';

export function activate(context) {
    console.log('≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡ C/C++ ≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡≡');
    window.showInformationMessage('C/C++ Extension is now Active! Clangd is ready.');

    lsp.registerServer(['c', 'cpp'], {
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

    context.subscriptions.push({
        dispose: () => lsp.unregisterServer(['c', 'cpp']),
    });

    console.log('[Extension: C/C++] Initialization Complete.');
}

export function deactivate() {
    window.showInformationMessage('C/C++ Extension deactivated.');
    console.log('[Extension: C/C++] Shutting down.');
}
