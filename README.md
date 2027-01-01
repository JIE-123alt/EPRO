# CXE
[Open CXE on the web](https://tutu-zj88.vercel.app/)

CXE is a personal iPhone and laptop workspace for a ballet studio administrator in Malaysia. It opens in a device workspace. The connected web edition also lets the administrator sign in on both devices to share saved work.

## Install on iPhone using Vercel

You can do the one-time setup in Safari on your iPhone. The iPhone edition works without a laptop, a Supabase account or an AI key.

1. For an existing Vercel project connected to this repository, deploy the latest `main` branch to its current production address. For a new site, sign in to Vercel and import `JIE-123alt/EPRO`. The included configuration builds the app with Vite. Leave environment variables empty for a device-only workspace. [Open Vercel’s project importer](https://vercel.com/new)
2. When Vercel finishes, open the project’s **production** `.vercel.app` address in Safari. Use this same address for future updates.
3. In Safari, tap **Share → Add to Home Screen**. In the compact toolbar, **Share** is under **More**. Leave **Open as Web App** on if it appears, then tap **Add**.
4. Open the new **CXE** icon while online and wait for **Ready for offline use**. The **iPhone app** section shows the download status and lets you retry an interrupted download.

The app stores the grammar lessons, writing templates, artwork and photo reader for offline use. Try closing it, switching on flight mode and reopening the icon. Saved work belongs to that Home Screen app and address. Removing the app or clearing its website data can erase device records, so save a backup under **My workspace** first. Account sync and optional AI assistance use an internet connection.

To update an existing iPhone installation, open its current icon while online, then close and reopen it after the update downloads. Keeping the same installation and production address preserves its device workspace.

## Use the app

- **Grammar studio** includes nine ballet studio lessons across three levels and three everyday English lessons. Each lesson has a six-question practice activity. Studio lessons include Bahasa Melayu notes and studio examples. Completed lessons add words to vocabulary review.
- **Studio calendar** holds the studio's 2027 closures, breaks and class-as-usual days alongside Penang public holidays. Add, edit or remove dates, mark a public holiday as closed or class as usual, and start a closure notice from any closure. Public holidays are included for 2027; check them against the state's official list.
- **Announcement writer** creates formal drafts for class rescheduling, holiday closures, tuition fees, extra lesson charges, rehearsals and general announcements. Closure dates can be filled from the studio calendar, which also counts the month's lessons for the extra lesson calculator. Enter the confirmed details, generate a draft, review its title and message, then save or copy it. Writing checks suggest targeted corrections without changing dates or fees.
- **Photo to Excel** reads printed rosters. Choose a picture, drop it on the page or tap **Take photo** on a phone. Use a clear, straight-on image with one name per line. The reader recognises Latin-script names and can pick up a class or group column. Check spelling and order against the photo, edit any row, and add or remove entries. **Add another photo** appends a second page. **Export Excel** downloads a numbered `.xlsx` workbook with an optional class or group column. **Save list** keeps the editable list in your workspace.
- **Studio phrasebook** offers English and Bahasa Melayu expressions for parent enquiries, fees, replacement lessons, RAD examinations, competitions and office administration. Search, bookmark or copy a phrase.
- **My notebook** stores learning notes and completed activities.
- **My workspace** has **Save backup**, which writes drafts, name lists, notes, calendar changes and learning progress to one `.json` file, and **Restore backup**, which shows what the file holds before replacing the current workspace. On a phone, choose **Save to Files** in the share sheet. Restore on another device to copy your work there. Backup files can contain students' names, so keep them private.

The writer prepares text for an administrator to review and share. Times in templates use Malaysian local time. Photos and raw recognised text are processed in the browser. A saved list contains its title, reviewed names and groups. You can type any spelling or script in the review table.

## Standalone edition

Unzip the portable release and open **CXE.html** in a desktop browser. This file includes the artwork, fonts, lessons, templates, text-recognition engine, language data and Excel writer. It works offline. When upgrading an existing standalone copy, replace it using the same filename, folder and browser profile to revisit saved work. Private browsing or clearing browser storage can remove device data.

To use this edition on a phone, connect the phone and laptop to the same private Wi-Fi. On a laptop with Python 3, run `python3 "Open on phone.py"` in the extracted folder (on Windows, use `py "Open on phone.py"`). Open the displayed phone address in your phone's browser and keep the laptop window open. This launcher serves the app file. Each device keeps its own saved work, and you can share an exported Excel file between them. For automatic sync, use the connected web edition below.

## Develop and build

Use Node.js 22 or later with npm. From the repository root, run the following commands.

```sh
npm ci
npm run dev
```

The default development server and production build work without environment variables. Run the following commands for automated checks and distributable builds.

```sh
npm test
npm run build
npm run build:portable
```

The web build is in `dist/`. The standalone edition is in `dist-portable/CXE.html`. Run `npm run preview` to serve the web build locally.

## Account sync

For one admin on two devices, connect the web edition to a Supabase project. Apply `supabase-schema.sql` once to a new project. Enable email authentication and disable **Allow new users to sign up** in Supabase Authentication settings. In **Authentication → Users → Add user**, create and confirm the studio admin's email and password. Configure the following variables before building the frontend.

| Variable | Use |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable or anon public key |

Open the web address on both devices and sign in under **My workspace**, accessible from the crown in the top-right corner. Sign in before saving work you want on both devices. Device and account workspaces keep separate records. Saved name lists refresh when returning to the app or opening **Saved lists**. Simultaneous edits to the same list preserve the later edit as a separate copy. The table uses row-level security for per-user access.

In local development the two public settings can go in an ignored `.env.local` file. The development UI supports creating a disposable account when it connects to a loopback Supabase server. The original ClearTalk progress table, lesson IDs, saved drafts and vocabulary records remain compatible.

## Optional AI assistance

The web edition includes the Vercel function `api/claude.js` for signed-in users. It can refine a draft or generate vocabulary for a custom topic. The server verifies the Supabase session and sends the selected draft or topic to Anthropic. Store `ANTHROPIC_API_KEY` in server-side environment settings. The optional `ANTHROPIC_MODEL` setting selects a different Messages API model. The default is `claude-sonnet-5-5`.

For a hosted installation, import the repository into Vercel with the Vite preset, set the two public Supabase variables and add the server-side key if AI is needed. Vercel serves the frontend and the API function. For local function development use `vercel dev --local` with the same settings. The static edition supports all guided lessons and announcement templates.

## Managed cloud workspace

The prepared environment includes `/workspace/.cleartalk-dev/run-local`. From `/workspace/EPRO`, use `/workspace/.cleartalk-dev/run-local dev` for local Supabase, Vite and the Vercel function. Use `/workspace/.cleartalk-dev/run-local build` for a build connected to the local backend.

## Artwork and fonts

The ballet ribbon icon and pointe shoe artwork were created for CXE. DM Sans and Playfair Display are self-hosted. Their licence files are in `public/fonts/`. Attribution for the on-device reader, English language data and Excel writer is in `public/licences/ocr-and-excel.txt`.
