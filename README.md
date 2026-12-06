
# C/C++ for Mono Studio
This extension provides language support for C and C++ in Mono Studio IDE, powered by the clangd language server. It offers intelligent code completion, formatting, and background indexing to enhance the development experience on mobile and desktop environments.
## Features
 * **IntelliSense**: Smart completions based on variable types, function definitions, and imported modules.
 * **Code Navigation**: Go to Definition and Find References for C/C++ symbols.
 * **Diagnostics**: Real-time error and warning reporting via clangd.
 * **Formatting**: Automatic code formatting support.
 * **Background Indexing**: Faster code searches and symbol management.
 * **Signature Help**: Parameter hints while typing function calls.
## Requirements
This extension requires the following packages to be installed in your environment (e.g., Termux or Alpine Linux):
 * clang-extra-tools (for clangd)
 * g++ (compiler)
 * make (build tool)
 * libc-dev (standard C library headers)
The extension will automatically attempt to verify these dependencies using the checkCmd during activation.
## Extension Settings
This extension contributes the following settings through Mango Studio:
 * lsp.c.enabled: Enable or disable C language features.
 * lsp.cpp.enabled: Enable or disable C++ language features.
 * lsp.cpp.signatureHelp: Show signature help for C/C++ parameters.
 * lsp.cpp.clangdBackgroundIndex: Enable clangd background indexing for faster searches.
 * lsp.cpp.clangdCompileCommands: Specify the path to the compile_commands.json directory.
## Known Issues
 * Performance may vary depending on the device hardware during initial background indexing of large projects.
 * Ensure that the clangd binary is accessible in your system PATH.