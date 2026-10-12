# Desktop development refresh

`pnpm run dev:desktop` serves the renderer through Vite; workspace UI/asset edits
must propagate to the existing Electron window. Main, Host and CLI bundles are
separate running processes: compiling them does not hot-replace their executing code.
Do not kill active sessions to emulate renderer HMR.

E2E Vite instances must use a cache directory under their isolated temporary fixture,
never the desktop development server's optimizer cache. Sharing the cache changes
dependency metadata under an active renderer and can invalidate its URLs. A regression
checks an imported fixture module changes its visible value without a page reload.
Logo tests verify the blue/white asset is present in the running development window
and both model selectors; lifecycle state remains owned by the existing Host.
