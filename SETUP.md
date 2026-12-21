# Shiv Gourakhnath Car Rental — setup guide

This is a mobile-first website starter for the business in Sector 75, Faridabad.

## Included
- Public customer website with car cards, daily rates and availability.
- Booking enquiry form that opens WhatsApp with the selected car and dates.
- Two WhatsApp contact numbers: +91 89506 70381 and +91 94161 37414.
- Private owner login.
- Owner tools to add/edit/delete cars, change availability, add rental records, and upload customer photos and agreement files.
- Private owner-only storage for rental documents.

## 1. Create the free database and owner login
1. Create a project at Supabase (choose the Free plan).
2. In the Supabase project, open **SQL Editor**, create a new query, paste all of `supabase-setup.sql`, and run it.
3. Open **Authentication → Users** and add your owner email/password. Disable public sign-ups in Authentication settings so visitors cannot create owner accounts.
4. Open **Project Settings → API** and copy the Project URL and `anon` / publishable public key.
5. Paste those two values into `config.js`. Do not use the `service_role` key anywhere in this website.

## 2. Publish free on GitHub Pages
1. Create a GitHub account and a new public repository, e.g. `shiv-gourakhnath-car-rental`.
2. Upload `index.html`, `styles.css`, `app.js`, `config.js`, and `supabase-setup.sql` (the SQL file is only for setup; it need not be public, so preferably keep it outside the published folder after setup).
3. In repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/root`, then Save.
4. GitHub will provide your free `github.io` website address.

## 3. Important security notes
- Never publish your Supabase `service_role` key or database password.
- The supplied SQL enables public read-only access to car listings. Rental records and the `private-documents` bucket require an authenticated session.
- Create only your own owner user; disable public sign-ups.
- The owner portal is protected by Supabase authentication and database/storage row-level security.
- Use customer photos and agreements only where you have the customer's permission. Store only documents genuinely needed for the rental process.

## 4. How to use the owner portal
1. Open the website on your phone.
2. Tap **Owner Login** and sign in with the owner email/password created in Supabase.
3. Tap **Add Car** to enter the name, daily rate, seats, fuel, transmission, availability and photo.
4. Use **Edit**, **Mark rented**, or **Mark available** to update vehicles.
5. Open **Rental Records → Add Rental** to save customer name, phone, dates, amount, customer photo and agreement (image/PDF).
6. When the car comes back, tap **Mark returned**.

## Notes / current scope
- Customer booking requests are sent directly to WhatsApp; they are not online confirmations and do not reserve a car automatically.
- The WhatsApp booking action currently opens the first number (+91 89506 70381). Both numbers are shown as contact options in the footer. If you prefer a number chooser in the booking form, that can be added.
- This project does not yet include online payments, automatic date-based availability checks, or a customer booking database.
- Supabase and GitHub free plans have limits and terms that can change. Check their current plan limits before storing many large files.
