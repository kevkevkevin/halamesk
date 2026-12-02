# Halamesk digital experience

A cinematic, responsive brand site for Halamesk, built from the supplied company profile and visual identity.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
```

## Experience highlights

- GSAP and Lenis motion system
- 72-frame, scroll-directed cinematic sequence
- Expanding and parallax imagery
- Pinned horizontal project gallery
- Responsive mobile navigation and layouts
- Reduced-motion support

All project imagery, company copy, brand colors, and contact details are derived from the client-provided documents.

## Content Studio

The client CMS is available at `/admin.html`. It manages bilingual page copy,
services, projects, project galleries, reusable media, contact information,
social links and homepage SEO without changing the animation code.

The CMS uses Clerk for authentication, Vercel Functions for its API and a
public Vercel Blob store for published JSON and website media. The public site
falls back to the content bundled in `src/cms-seed.js` until the integrations
are connected and the first CMS publication is made.

Required Vercel configuration:

1. Add the Clerk Marketplace integration and disable public sign-up after the
   client administrator is invited.
2. Add a public Vercel Blob store to the project.
3. Clerk through Vercel automatically adds
   `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`. For a manual
   Clerk setup, `VITE_CLERK_PUBLISHABLE_KEY` remains supported. Optionally add
   `CMS_ADMIN_USER_IDS` to restrict publishing to selected Clerk users.
4. Redeploy, visit `/admin.html`, sign in, review the seeded content and choose
   **Publish changes** once to initialize the live content document.

See `.env.example` for the full variable list.
