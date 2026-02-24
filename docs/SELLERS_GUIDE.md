# Seller's Guide for Agents

Version: 2.0  
Date: 2026-02-24

## 1. Introduction

Welcome to the v-property Agent Portal. This guide shows you how to get a listing live, manage updates, and handle enquiries without delays.

This guide is for estate agents who use v-property to publish property stock in Vhembe and nearby areas.

Before you start:

- You need an agent account (`/agent/register` or `/agent/login`).
- You need an active subscription before you can submit for review.
- You need at least 3 photos per listing.
- You need a modern browser and stable internet.
- Keep your contact details and cell number current.

See screenshot:  
![Agent dashboard overview](./guide-images/2026-02-24/12-agent-dashboard.png)

## 2. Quickstart Guide

1. Register or sign in (`/agent/register` or `/agent/login`).
2. Activate your plan at `/agent/subscription`.
3. Create a draft at `/agent/listings/new`.
4. Complete key fields: title, category, price, and description.
5. In Location, choose **Local Municipality**, then **Town**, then optional **Sub-area**.
6. Add photos (minimum 3), reorder, and remove weak photos.
7. Submit for review.
8. Track status and act quickly if changes are requested.

### Worked Example A (For Sale)

Copy and edit:

```text
Title: 3-Bed Family Home in Thohoyandou
Category: Residential
Sale type: For Sale
Price: R1 280 000
Location: Local Municipality = Thulamela, Town = Thohoyandou, Sub-area = Sibasa
Description: Neat three-bedroom home with secure yard, close to schools and shops.
Photos: 6 clear images, exterior first.
```

### Worked Example B (To Rent)

Copy and edit:

```text
Title: 2-Bed Flat To Rent in Makhado
Category: Residential
Sale type: To Rent
Price: R7 900 per month
Location: Local Municipality = Makhado, Town = Louis Trichardt (Makhado), Sub-area = Dzanani
Description: Secure flat with fitted kitchen, prepaid electricity, and covered parking.
Photos: 4 clear images, living area first.
```

See screenshot:  
![New listing wizard step](./guide-images/2026-02-24/14-agent-listings-new.png)

## 3. Core Features

### Agent register and login

- Register once at `/agent/register`.
- Sign in at `/agent/login`.
- If login fails, check email spelling and password first.

### Subscription and billing

- Submit-for-review is blocked until subscription is active.
- Use `/agent/subscription` to subscribe or manage billing.
- Okay, if submit is blocked, open subscription first and retry.

See screenshot:  
![Subscription and billing page](./guide-images/2026-02-24/15-agent-subscription.png)

### Listing wizard (IDP-aligned location)

- Add listing basics first, then complete Location.
- Location order matters:
- Local Municipality (required)
- Town (required, scoped by municipality)
- Sub-area (optional, shown when available)
- This keeps records aligned with the IDP directory and route structure.

### Photos and media manager

- Minimum upload is 3 photos.
- Reorder photos to set the cover image first.
- Delete blurry, dark, duplicated, or outdated photos.
- Save after major media edits.

### Photo checklist

- Cover image is clear and honest.
- At least 3 photos uploaded.
- Key rooms or land views included.
- No screenshots, IDs, or personal documents.
- Final order reviewed before submit.

### Review lifecycle and statuses

- Draft -> Pending Review -> Active.
- If changes are requested, status moves back to Draft for edits.
- Rejected listings remain read-only; create a new draft and apply feedback.

### Enquiries and lead handling

- Leads come from the listing enquiry form.
- Reply quickly with clear next steps and your cell number where needed.
- High-frequency repeats can trigger throttling messages:
- `Duplicate enquiry detected`
- `Too many requests`

### Browse areas (IDP structure)

- Start at `/areas/limpopo/vhembe`.
- Path flow is: Vhembe -> Local Municipality -> Town -> Sub-areas.
- Municipality pages show towns with for-sale and to-rent counts.
- Town pages show sub-area counts and quick links.
- Canonical listing paths:
- `/for-sale/limpopo/vhembe/:localMunicipality/:town`
- `/to-rent/limpopo/vhembe/:localMunicipality/:town`
- Optional sub-area paths are also available for deeper filtering.

See screenshot:  
![IDP areas directory view](./guide-images/2026-02-24/05-areas.png)

## 4. Troubleshooting & FAQ

- **Please fix the highlighted fields.**  
  A required value is missing or invalid. Okay, fix highlighted inputs and save again.

- **Create the draft first to start uploading photos.**  
  Save the listing first, then reopen the draft and upload media.

- **Subscription required.**  
  Activate billing in `/agent/subscription` before submit-for-review.

- **Choose Local Municipality and Town before you submit for review.**  
  Open Location and select both required fields, then submit again.

- **Duplicate enquiry detected / Too many requests.**  
  Wait for cooldown, then submit one complete enquiry.

- **Pending Review is locked.**  
  The listing is under moderation; wait for outcome before editing.

- **Rejected listing is read-only.**  
  Start a fresh draft, apply review notes, and resubmit.

See screenshot:  
![Agent login and support entry point](./guide-images/2026-02-24/09-agent-login.png)

## 5. Additional Resources

- Contact page: `/contact`
- Canonical areas directory: `/areas/limpopo/vhembe`
- For sale entry point: `/for-sale`
- To rent entry point: `/to-rent`
- Support mailbox placeholder: `support@vprop.co.za`
- Admin mailbox placeholder: `admin@vprop.co.za`

See screenshot:  
![Contact and support page](./guide-images/2026-02-24/08-contact.png)
