import type { NextConfig } from 'next';

// This example lives inside the library repo; keep Turbopack's root here
// so it resolves `next` from this folder's node_modules.
const config: NextConfig = { turbopack: { root: import.meta.dirname } };
export default config;
