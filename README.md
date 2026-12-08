# Whole-Home Repairs Pilot Tracker

A small Vite site for nonprofit home repair practitioners that tracks the
federal Whole-Home Repairs pilot (Sec. 202 of the 21st Century ROAD to Housing
Act): updates, key dates, open questions, a plain-language summary of the law,
and the sources the daily check watches.

The site reads a Google Sheet every time someone opens it, so it never needs
redeploying when the tracker changes. A daily task updates the Sheet; the site
shows whatever is there.

- The Sheet must stay shared as "Anyone with the link can view".
- Don't rename the Sheet's tabs or header cells; the site looks them up by name.
- To point the site at a different Sheet, change `SHEET_ID` in `src/config.js`.

## Deploy on Vercel

1. Put this folder in a GitHub repository (upload the files, or push them).
2. In Vercel, choose **Add New > Project** and import that repository.
3. Vercel detects Vite on its own. If it asks: framework **Vite**, build
   command `npm run build`, output directory `dist`. No environment variables
   are needed.
4. Click **Deploy**. Every later push to the repository redeploys the site.

## Run it on your computer

```
npm install
npm run dev
```
