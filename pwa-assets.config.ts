import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Quelle: public/logo.svg (bis das Firmenlogo vorliegt: Platzhalter-Favicon)
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.3, resizeOptions: { background: '#14171a' } },
    apple: { ...minimal2023Preset.apple, padding: 0.3, resizeOptions: { background: '#14171a' } },
  },
  images: ['public/favicon.svg'],
})
