# Zone Global Fan Journey

ZONÉ — COMPLETE GLOBAL ENTERTAINMENT WEBSITE



CM ENTERTAINMENT | OFFICIAL ZONÉ BOY GLOBAL PORTAL



FULL WEBSITE, ADMIN DASHBOARD, TICKETING, WORLD TOUR, MERCHANDISE, PAYMENTS & GOOGLE INTEGRATION



IMPORTANT:

Build and complete the entire ZONÉ website as one fully integrated, production-ready platform.



Do not build only a landing page or visual prototype. All pages, buttons, forms, database operations, customer features, and admin features must be functional.



Use the existing website as a content and feature reference, but create a fresh, premium, modern design.



==================================================



1. OFFICIAL PROJECT INFORMATION

   ==================================================



Website: ZONÉ Official Website



Company: CM ENTERTAINMENT



Artist: ZONÉ BOY



Official Super Admin Gmail:

blaisevexe0@gmail.com



Existing website reference:

https://zoneofficiawebsite.lovable.app



Existing Supabase project:

https://hrvgebrtwfuhshdrlalf.supabase.co



IMPORTANT:



- Reuse the existing Supabase project.

- Do not create another Supabase project.

- Do not delete existing tables or records.

- Inspect all existing table schemas before changing anything.

- Preserve existing customers, reservations, ticket orders, products, and memberships.

- Use safe migrations only when necessary.



Existing tables to inspect and reuse:

announcements, artists, comments, event_staff, likes, memberships, notifications, platform_config, posts, product_orders, products, profiles, reservation_holds, ticket_orders, ticket_types, ticketing_records, tour_events, user_roles.



==================================================

2. NEW WEBSITE DESIGN



Create a premium futuristic K-pop entertainment website.



Design direction:



- Black

- Charcoal

- Silver

- White

- Metallic chrome accents

- Elegant modern typography

- Cinematic hero banners

- Premium product cards

- Smooth transitions

- Subtle animations

- Modern navigation

- Responsive mobile-first layout



Make it look like a professional global entertainment agency website.



Avoid generic templates and cluttered layouts.



Use digital artwork and official assets only. Never use the administrator's personal photo as merchandise or release artwork. Do not invent official artist photos or claim generated artwork is official photography.



==================================================

3. COMPLETE PUBLIC WEBSITE



Create and connect all these pages:



- Home

- About CM Entertainment

- About ZONÉ

- Artists

- Individual Member Profiles

- Music

- Albums

- Mini Albums

- Singles

- Discography

- Music Videos

- News

- Announcements

- Events

- Schedules

- World Tour

- Ticketing

- Official Merchandise Shop

- Membership

- Official Fanclub

- Community

- Customer Account

- Contact

- FAQ

- Terms and Conditions

- Privacy Policy



Every navigation item must open its correct page.



==================================================

4. HOMEPAGE



Include:



- Cinematic main banner

- Featured artist

- Latest music releases

- Latest announcements

- Upcoming events

- World Tour highlights

- Official merchandise

- Membership promotion

- Community section

- Company introduction

- Social media links

- Footer



All homepage sections must be manageable from the Admin Dashboard.



==================================================

5. ARTIST AND MEMBER MANAGEMENT



Create artist and individual member profiles.



Each profile supports:



- Name

- Stage name

- Profile image

- Biography

- Position

- Birthday, if officially provided

- Social media links

- Gallery

- Discography

- Music releases

- Events

- Announcements



Admin can add, edit, publish, and unpublish profiles.



Do not invent personal information.



==================================================

6. MUSIC AND RELEASE MANAGEMENT



Support:



- Albums

- Mini albums

- Singles

- Digital singles

- Solo releases

- Special releases

- Tracklists

- Music videos

- Release dates

- Cover artwork

- Streaming platform links

- Member credits



Admin can create, edit, schedule, publish, and unpublish releases.



Use unique digital artwork for each release. Do not reuse unrelated uploaded personal images.



==================================================

7. GLOBAL WORLD TOUR SYSTEM



Build a complete international World Tour page.



Include continents:



Asia, North America, South America, Europe, Oceania, Middle East, and Africa.



Provide a country database including:



ASIA:

South Korea, Japan, Philippines, Singapore, Thailand, Malaysia, Indonesia, Vietnam, Taiwan, Hong Kong, Macau, China, India, Pakistan, Bangladesh, Sri Lanka, Nepal, Mongolia, Cambodia, Laos, Myanmar, Brunei.



NORTH AMERICA:

United States, Canada, Mexico.



SOUTH AMERICA:

Brazil, Argentina, Chile, Peru, Colombia, Ecuador, Uruguay, Paraguay.



EUROPE:

United Kingdom, France, Germany, Spain, Italy, Netherlands, Belgium, Poland, Portugal, Switzerland, Sweden, Denmark, Norway, Finland, Austria, Ireland, Czech Republic, Hungary, Greece, Romania, Turkey.



OCEANIA:

Australia, New Zealand, Fiji.



MIDDLE EAST:

United Arab Emirates, Saudi Arabia, Qatar, Kuwait, Bahrain, Oman, Israel, Jordan.



AFRICA:

South Africa, Egypt, Morocco, Nigeria, Kenya, Ghana, Tunisia.



Include:



- Country flags

- City selection

- Venue information

- Concert dates

- Local timezones

- Tour posters

- Ticket links

- Interactive world map

- Continent filters

- Country filters

- Upcoming concerts

- Completed concerts

- To Be Announced destinations



Allow administrators to add unlimited countries, cities, venues, and concert dates.



Do not display unconfirmed destinations as confirmed concert stops.



==================================================

8. COMPLETE TICKETING SYSTEM



Create a real ticketing platform.



Ticket categories:



- VIP

- VVIP

- Premium

- Standing

- Seated

- General Admission

- Custom categories



Support:



- Ticket pricing

- Ticket inventory

- Seat selection

- Quantity selection

- Membership presale

- Fanclub presale

- Royal VIP presale

- General sale

- Access codes

- Purchase limits

- Reservation countdown

- Checkout

- Payment verification

- QR ticket generation

- Ticket wallet

- Booking history



RESERVE & CONTINUE BUTTON:



This is a critical requirement.



Make the RESERVE & CONTINUE button fully clickable and functional.



When clicked:



1. Validate the event.

2. Validate the selected category.

3. Validate quantity or seat selection.

4. Check inventory on the server.

5. Create a reservation hold in Supabase.

6. Save the reservation reference.

7. Redirect the customer to checkout.

8. Display the reservation countdown.

9. Allow payment method selection.



Do not disable the button because of an incorrect scheduled-time condition.



Admin controls must include:



- OPEN SALES NOW

- PAUSE SALES

- CLOSE SALES

- SCHEDULE SALES



OPEN SALES NOW must override a future scheduled opening time for customers who meet the configured eligibility requirements.



Only block reservations for real reasons such as sold-out inventory, unpublished events, cancelled events, or explicit presale restrictions.



Do not silently disable buttons. Show understandable error messages.



Prevent duplicate reservations and overselling using secure server-side inventory operations.



IMPORTANT:

Inspect the existing reservation_holds schema. Do not assume it has a status column. Safely adapt the code to actual columns or create a safe migration.



==================================================

9. COMPLETE PAYMENT METHODS AND PROCESSING



Create a fully integrated payment system for ticketing, merchandise, and membership purchases.



Potential payment methods:



PHILIPPINES:



- GCash

- Maya

- Visa

- Mastercard

- JCB

- QR Ph

- Online Banking



INTERNATIONAL:



- Visa

- Mastercard

- American Express

- JCB

- PayPal

- Apple Pay, where supported

- Google Pay, where supported



Payment gateway options:



- PayMongo

- Xendit

- Stripe

- PayPal



Only show methods supported by an actually connected payment provider.



Payment process:



1. Customer reviews order.

2. Customer enters required details.

3. Customer selects an available payment method.

4. Customer clicks PAY NOW.

5. System validates the order.

6. System creates a payment session securely.

7. Customer completes payment through the provider.

8. Server verifies the payment.

9. Webhook updates the transaction.

10. Order status updates.

11. Confirmation is displayed.

12. Receipt becomes available.



Payment statuses:



- Unpaid

- Pending

- Processing

- Awaiting Confirmation

- Paid

- Failed

- Cancelled

- Expired

- Partially Refunded

- Refunded

- Disputed



Provide:



- Transaction reference

- Provider transaction ID

- Payment history

- Retry payment

- Payment receipt

- Refund request

- Admin payment monitoring



Never mark a payment as successful based only on a browser redirect.



Never create fake transaction references or fake successful payment confirmations.



Never store card numbers or CVV.



Never expose payment secrets in frontend code.



Payment gateways require actual account authorization, API credentials, and webhook configuration.



==================================================

10. OFFICIAL MERCHANDISE SHOP



Build a complete online merchandise shop.



Categories:



- Albums

- Photocards

- Lightsticks

- Apparel

- Accessories

- Collectibles

- Limited Edition

- Member Merchandise

- Special Collections



Product features:



- Product images

- Product gallery

- Description

- Price

- Stock

- Variants

- Quantity selector

- Add to Cart

- Buy Now

- Shopping Cart

- Checkout

- Payment

- Order Confirmation

- Order History

- Shipping Information

- Tracking

- Cancellation Request

- Refund Request



Admin merchandise management:



- Add products

- Edit products

- Delete products

- Upload artwork

- Manage prices

- Manage stock

- Manage variants

- Manage categories

- Publish and unpublish

- Process orders

- Update order status

- Manage shipping and tracking



All product and order data must persist in Supabase.



==================================================

11. MEMBERSHIP AND FANCLUB



Create membership plans such as:



- Z-ONE Royal VIP

- Official Fanclub

- Other administrator-created tiers



Include:



- Membership application

- Benefits

- Application status

- Payment

- Verification

- Approval and rejection

- Digital membership card

- Unique member ID

- Expiration date

- Renewal

- Membership history

- Presale eligibility



Only verified and eligible members can access restricted presales.



==================================================

12. COMMUNITY SYSTEM



Include:



- Customer profiles

- Posts

- Comments

- Likes

- Replies

- Notifications

- Report content

- Admin moderation

- Community guidelines



Use database-backed records.



==================================================

13. GOOGLE ACCOUNT AND GMAIL INTEGRATION



OFFICIAL SUPER ADMIN EMAIL:



blaisevexe0@gmail.com



Use this exact address as the designated Super Admin account.



Requirements:



- Connect Google OAuth through Supabase Auth.

- Add Continue with Google.

- Allow customers to log in using Google.

- Support verified email addresses.

- Persist login sessions securely.

- Redirect the Super Admin to the Admin Dashboard.

- Redirect customers to their customer dashboard.

- Prevent ordinary customers from accessing admin routes.

- Verify the Super Admin email against the authenticated account.

- Assign the Super Admin role securely through trusted server-side setup.

- Do not allow users to promote themselves.



Set up administrator email notifications for:



- New registrations

- New ticket orders

- New merchandise orders

- Payment confirmations

- Failed payments

- Membership applications

- Refund requests

- Reservation issues

- Contact form submissions

- Important administrative events



Use blaisevexe0@gmail.com as the notification recipient.



Support notification preferences and email templates.



IMPORTANT:

Putting an email address in code does not connect the Gmail account.



Use official Google OAuth authorization and a supported email provider. If credentials are missing, show the exact configuration needed. Never ask the administrator to paste private passwords or secret keys into frontend code.



==================================================

14. CUSTOMER ACCOUNT DASHBOARD



Include:



- Profile

- Edit Account

- Login Security

- Verified Email

- Orders

- Ticket Wallet

- Membership

- Payment History

- Notifications

- Saved Events

- Logout



Customers must only access their own private information.



==================================================

15. COMPLETE ADMIN DASHBOARD



Create a secure, fully functional Admin Dashboard.



Super Admin:

blaisevexe0@gmail.com



Admin modules:



- Dashboard Overview

- Website Content

- Homepage Management

- Navigation Management

- Artist Management

- Music Management

- Release Management

- World Tour Management

- Country Management

- City Management

- Venue Management

- Event Management

- Ticketing Management

- Reservation Management

- Payment Management

- Merchandise Management

- Product Orders

- Membership Management

- Customer Management

- Announcement Management

- Community Moderation

- Notifications

- Email Settings

- Website Settings

- Staff and Roles

- Activity Logs



Dashboard statistics:



- Total Customers

- Total Orders

- Total Ticket Sales

- Total Reservations

- Total Products

- Merchandise Orders

- Membership Applications

- Upcoming Events

- Recent Transactions

- Recent Activities



Admin must be able to add, edit, save, publish, unpublish, and manage records.



All changes must be persistent.



==================================================

16. ADMIN SALES AND TIME CONTROLS



Provide readable 12-hour AM/PM date and time selectors.



Default admin timezone:

Asia/Manila



Allow the administrator to choose event-specific timezones.



Provide:



- Open Sales Now

- Pause Sales

- Close Sales

- Schedule Sales

- Edit Opening Time

- Edit Closing Time



Ensure manual sales controls work immediately and are not overridden by stale scheduled settings.



Display clear sales statuses to customers.



==================================================

17. NOTIFICATIONS AND ANNOUNCEMENTS



Create database-backed announcements and notifications.



Support:



- New releases

- New events

- New tour stops

- Ticket presales

- General sale openings

- Sold-out events

- Order updates

- Payment updates

- Membership updates

- Merchandise updates



Allow admin preview and approval before publishing announcements.



Use email notifications only after an actual email provider is connected.



==================================================

18. CONTACT AND CUSTOMER SUPPORT



Create:



- Contact form

- FAQ

- Support tickets

- Customer inquiries

- Admin responses

- Inquiry status

- Email notification when configured



Save submissions to Supabase.



==================================================

19. DATABASE AND SECURITY



Use the existing Supabase project:



https://hrvgebrtwfuhshdrlalf.supabase.co



Requirements:



- Reuse existing tables.

- Inspect the actual database schema first.

- Add only necessary missing tables or columns.

- Preserve existing records.

- Use Supabase Auth.

- Use Supabase Storage for persistent uploads.

- Implement Row Level Security.

- Secure admin-only operations.

- Use server-side validation.

- Prevent unauthorized role changes.

- Prevent duplicate transactions.

- Use database transactions for inventory and reservations.

- Use secure webhook verification.

- Do not expose service role keys.

- Do not use localStorage as the permanent database.



All content must persist after:



- Refreshing

- Closing and reopening the website

- Logging out and logging back in

- Opening on another device



Use realtime updates where appropriate.



==================================================

20. EVERY BUTTON MUST WORK



Perform a complete website-wide interactive audit.



Check EVERY:



- Button

- Link

- Icon action

- Menu

- Navigation item

- Tab

- Dropdown

- Form

- Search field

- Filter

- Sort control

- Date picker

- Time picker

- Checkbox

- Radio button

- Modal

- Popup

- Card action

- Upload control

- Pagination

- Admin action

- Customer action



No dead buttons.



No decorative buttons pretending to work.



No broken links.



No empty pages.



No incorrect routes.



No invisible overlays blocking clicks.



No buttons that stay loading forever.



No buttons that fail silently.



All controls must have actual actions and understandable feedback.



If an external integration is not connected, explain what is missing instead of pretending it works.



==================================================

21. MOBILE AND DESKTOP RESPONSIVENESS



Test on:



- Android

- iPhone

- Tablet

- Desktop



Fix:



- Mobile navigation

- Button sizes

- Overlapping elements

- Broken layouts

- Horizontal scrolling

- Modal overflow

- Checkout display

- Admin dashboard responsiveness

- Form usability



==================================================

22. FINAL FULL SYSTEM TESTING



Test the complete customer journey:



A. Register a customer.

B. Verify email.

C. Log in.

D. Browse events.

E. Open a World Tour destination.

F. Select a concert.

G. Select ticket category.

H. Click RESERVE & CONTINUE.

I. Confirm reservation is saved.

J. Continue to checkout.

K. Select an actually available payment method.

L. Complete a test payment through the provider's test environment.

M. Verify payment securely.

N. Generate QR ticket after confirmed payment.

O. View ticket in customer dashboard.



Test merchandise separately:

A. Open Merch Shop.

B. Select a product.

C. Add to cart.

D. Checkout.

E. Process payment.

F. Confirm order.

G. Verify order history.



Test Admin:

A. Sign in as the authorized Super Admin.

B. Open Admin Dashboard.

C. Add an announcement.

D. Publish an event.

E. Add a World Tour stop.

F. Open ticket sales.

G. Update merchandise stock.

H. Review an order.

I. Check payment records.

J. Refresh and verify all changes remain saved.



==================================================

23. FINAL DELIVERY REQUIREMENTS



Do not stop after generating the UI.



First inspect the existing project, existing integrations, database schema, and current implementation.



Then implement and test the entire system.



Do not replace working features unnecessarily.



Do not delete existing data.



Do not invent connected payment providers, Gmail authorization, or successful transactions.



At the end, provide a clear report showing:



1. Completed website pages.

2. Functional buttons and navigation.

3. Supabase connection status.

4. Google OAuth status.

5. Super Admin authorization status.

6. Email notification status.

7. Payment gateway status.

8. Ticketing and reservation status.

9. Merchandise checkout status.

10. Remaining configuration requirements.

11. Actual errors that still need fixing.



FINAL RULE:

The goal is one complete, connected, functional ZONÉ entertainment platform — not a collection of disconnected pages or a visual-only website.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://zone-global-fan-journey.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8e3db5c9-ef06-45fb-9c87-d794e983ab43).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
