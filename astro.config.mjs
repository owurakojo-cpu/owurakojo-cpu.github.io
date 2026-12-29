import { defineConfig } from 'astro/config';
import profile from './src/profile.json' with { type: 'json' };

export default defineConfig({
  site: profile.siteUrl || undefined,
  devToolbar: { enabled: false },
});
