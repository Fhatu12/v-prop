# Seller's Guide for Agents

Version: 3.0  
Date: 2026-02-24

## 1. Introduction

v-property is where you publish and manage property stock, and where buyers and tenants send an enquiry from the public site. You do your daily work in the Agent Portal: create listings, upload photos, submit for review, and track outcomes.

What you should have ready before you start:

- Your agent account details (register first if needed).
- An active subscription (required before submit for review).
- Listing basics: title, price, property details, and location.
- At least 3 clear photos.
- A working cell number for follow-up.

How the listing lifecycle works in plain language:

- You create a **Draft** and keep editing until complete.
- You submit, and it becomes **Pending Review**.
- After review, it can become **Active** (live on site), move back to **Draft** (changes requested), or become **Rejected**.
- If rejected, you fix the issues in a new draft and resubmit.

See screenshot:  
![Agent dashboard with your listing status overview](./guide-images/2026-02-24/12-agent-dashboard.png)

## 2. Quickstart Guide

### Step 1: Register

Go to `/agent/register`, fill in your details, and create your account.

### Step 2: Log in

Go to `/agent/login`, sign in, and confirm you can open your dashboard.

### Step 3: Subscribe

Open `/agent/subscription` and activate billing. Okay, you cannot submit for review until this is active.

See screenshot:  
![Subscription page where you activate and manage billing](./guide-images/2026-02-24/15-agent-subscription.png)

### Step 4: Create a draft listing (Basics)

Open `/agent/listings/new` and complete the basics first: title, listing type, category, and property type.

### Step 5: Location (Local Municipality + Town + Sub-area)

In Location, select in this order:

- Local Municipality (required)
- Town (required and scoped by municipality)
- Sub-area (optional, only when available)

This keeps your listing aligned to the IDP structure and helps users browse properly.

### Step 6: Price + details + description

Add price, beds/baths/parking where relevant, and write a short practical description. Keep it clear and honest.

### Step 7: Photos (minimum 3) + reorder

Upload at least 3 photos, reorder to put the best image first, and remove weak photos.

### Step 8: Submit for review

Submit once all required fields are complete and your subscription is active.

### Step 9: Track outcome

Check status in your listings. If changes are requested, edit and submit again quickly.

See screenshot:  
![New listing wizard for creating and updating drafts](./guide-images/2026-02-24/14-agent-listings-new.png)

### Worked example (For Sale) - copy and edit

```text
Title: 3-Bed Family Home in Thohoyandou
Sale Type: For Sale
Category: Residential
Price: R1 250 000
Location: Local Municipality = Thulamela, Town = Thohoyandou, Sub-area = Sibasa
Description: Neat three-bedroom home with secure yard, close to schools and shops.
Photos: 6 clear images, exterior first.
```

### Worked example (To Rent) - copy and edit

```text
Title: 2-Bed Flat To Rent in Louis Trichardt
Sale Type: To Rent
Category: Residential
Price: R7 800 per month
Location: Local Municipality = Makhado, Town = Louis Trichardt (Makhado), Sub-area = Dzanani
Description: Secure flat with fitted kitchen, prepaid electricity, and covered parking.
Photos: 4 clear images, living area first.
```

## 3. Core Features

### Public site walkthrough (what your clients see)

- **Home (`/`)**: key sections and promoted stock.
- **For Sale (`/for-sale`)**: active listings for sale.
- **To Rent (`/to-rent`)**: active rental listings.
- **Areas (`/areas/limpopo/vhembe`)**: IDP browsing path from municipality to town to sub-areas.
- **Listing page (`/listing/:id`)**: listing details, photos, and enquiry form.

See screenshot:  
![Public home page where buyers start browsing](./guide-images/2026-02-24/01-home.png)

### Areas browsing (IDP structure)

- Start at `/areas/limpopo/vhembe`.
- Open a Local Municipality to see town cards.
- Town cards show for-sale and to-rent totals.
- Top sub-areas show as quick links where data exists.
- Open a town to see sub-area counts and quick links.
- Canonical listing routes follow municipality and town:
- `/for-sale/limpopo/vhembe/:localMunicipality/:town`
- `/to-rent/limpopo/vhembe/:localMunicipality/:town`

See screenshot:  
![Areas page with municipality to town to sub-area navigation](./guide-images/2026-02-24/05-areas.png)

### Agent Portal walkthrough

- **Dashboard (`/agent`)**: your status summary and quick navigation.
- **Subscription (`/agent/subscription`)**: activate or manage billing.
- **My Listings (`/agent/listings`)**: view status, edit drafts, track outcomes.
- **Create/Edit wizard**: complete fields, location, and photos before submit.

See screenshot:  
![My Listings page where you track draft and review status](./guide-images/2026-02-24/13-agent-listings.png)

### Photo checklist (short and actionable)

- Minimum 3 photos uploaded.
- Best photo is first (cover image).
- Remove duplicates, blurry shots, and dark images.
- Show key spaces clearly (or full land view for plots).
- Confirm order before submit.

### How featured works

Featured listings get priority visibility on key browse surfaces, including the home page and category browse sections. Better images and clear pricing help featured stock perform better.

## 4. Troubleshooting & FAQ

### "Please fix the highlighted fields."

- **What it means:** One or more required fields are missing or invalid.
- **Why it happens:** A required input was skipped, or value format is wrong.
- **What to do:** Okay, scroll to each highlighted field, correct it, and save again.

### "Create the draft first to start uploading photos."

- **What it means:** The listing record does not exist yet.
- **Why it happens:** Photos can only attach after first save.
- **What to do:** Save the draft, reopen it, then upload photos.

### "Subscription required"

- **What it means:** Submit-for-review is blocked.
- **Why it happens:** Subscription is not active.
- **What to do:** Open `/agent/subscription`, activate billing, then submit.

### "Choose Local Municipality and Town before you submit for review."

- **What it means:** Required location fields are missing.
- **Why it happens:** Municipality or town was not selected.
- **What to do:** Open Location, choose Local Municipality and Town, then resubmit.

### "Duplicate enquiry detected / Too many requests"

- **What it means:** Enquiry throttling is active.
- **Why it happens:** Too many repeated requests in a short time.
- **What to do:** Wait for cooldown and send one complete enquiry.

### "Pending Review is locked"

- **What it means:** Listing is under review and read-only.
- **Why it happens:** You already submitted it.
- **What to do:** Wait for the review outcome. Edit only when returned to Draft.

### "Rejected listing is read-only"

- **What it means:** This version cannot be edited further.
- **Why it happens:** It failed moderation requirements.
- **What to do:** Create a fresh draft, apply feedback, and submit again.

See screenshot:  
![Agent login page if you need to restart access](./guide-images/2026-02-24/09-agent-login.png)

## 5. Additional Resources

Key links:

- Agent login: `/agent/login`
- Agent register: `/agent/register`
- Agent subscription: `/agent/subscription`
- Areas directory (IDP): `/areas/limpopo/vhembe`
- Contact page: `/contact`

Support placeholders:

- Support: `support@vprop.co.za`
- Admin: `admin@vprop.co.za`

How to generate screenshots and PDF:

- Run `npm run screenshots:guide` to capture guide images.
- Run `npm run sellers-guide:pdf` to regenerate the PDF from markdown.

See screenshot:  
![Contact page for general support and follow-up](./guide-images/2026-02-24/08-contact.png)
