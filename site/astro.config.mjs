import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';

export default defineConfig({
  site: 'https://f2x.github.io',
  base: '/c4-ish',
  integrations: [
    starlight({
      title: 'c4-ish',
      logo: { light: './src/assets/logo-light.svg', dark: './src/assets/logo-dark.svg', replacesTitle: true },
      customCss: ['./src/styles/identity.css'],
      description: 'The functional blocks of a KiCad project, kept as text and viewable without KiCad.',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/F2X/c4-ish' }],
      plugins: [starlightLinksValidator()],
      components: { PageFrame: './src/components/PageFrame.astro' },
      editLink: { baseUrl: 'https://github.com/F2X/c4-ish/edit/main/site/' },
      sidebar: [
        { label: 'Tutorial', items: [{ autogenerate: { directory: 'tutorial' } }] },
        { label: 'How-to guides', items: [{ autogenerate: { directory: 'how-to' } }] },
        { label: 'Reference', items: [{ autogenerate: { directory: 'reference' } }] },
        { label: 'Explanation', items: [{ autogenerate: { directory: 'explanation' } }] },
      ],
    }),
  ],
});
