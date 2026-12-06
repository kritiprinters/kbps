KRITI BOOKS AND PRINTING SERVICES — WEBSITE PACKAGE
==================================================

FILES
-----
index.html   Website structure and sections
style.css    Responsive desktop/tablet/mobile design
script.js    Supabase reads, feedback form, admin login, content and media controls
config.js    Supabase project URL and publishable key
SETUP.sql    Database tables, Row Level Security and Storage policies
README.txt   Setup instructions

WEBSITE FEATURES FROM YOUR PDF
------------------------------
- Responsive professional website
- Home, About Us, Services, Our Gallery, Contact Us and Feedback
- Editable website name, hero headline/description, About text and Services description
- Admin login using Supabase Authentication
- Admin media uploads for hero slides, About image, service/gallery media, logo and WhatsApp icon
- Portrait/Landscape media selection
- Feedback form saves to Supabase; feedback list is admin-only
- Managing Partner details: G. Srinivasa Reddy, 94949 66367,
  kritiprinters4123@gmail.com
- Map link and WhatsApp contact button

SUPABASE SETUP — DO THESE STEPS IN ORDER
----------------------------------------
1. Open https://supabase.com/dashboard and select your "Kriti Printers Website" project.
2. Open SQL Editor > New query.
3. Open SETUP.sql, copy all its contents into the SQL Editor and click RUN.
   This creates the tables, access policies, and the public "site-media" bucket.
4. Open Authentication > Users > Add user. Create the administrator email and password.
   The PDF did not specify an admin ID/password; use a secure email and unique password.
5. Copy the new user's UUID from Authentication > Users.
6. Return to SQL Editor and run this statement, replacing the sample UUID:
   insert into public.admin_users(user_id) values ('YOUR-USER-UUID');
   This grants website-admin permissions to that account only.
7. Confirm Project URL and Publishable key in Project Settings > API Keys.
   They are already entered in config.js from the supplied PDF. If the key has changed,
   replace SUPABASE_PUBLISHABLE_KEY with the current publishable key.
8. Open Authentication > URL Configuration and add your deployed website URL to
   Site URL and Redirect URLs (also add http://localhost:5500 for local testing).

RUN LOCALLY
-----------
- Extract the ZIP file.
- Open the folder in Visual Studio Code.
- Install/use the "Live Server" extension.
- Right-click index.html > Open with Live Server.
- Test feedback submission and Admin Login.

DEPLOY
------
Upload all six files to your hosting provider (for example GitHub Pages, Netlify or
your existing web hosting). Keep the files in the same folder. Add the deployed URL
to Supabase Authentication URL Configuration.

ADMIN PANEL
-----------
Click "Admin Login" at the bottom of the website.
Sign in with the Supabase Auth user that you added to public.admin_users.
Use Content to edit website text. Use Media Upload to add images/videos.
The upload limit is 50 MB per file. The supported formats are common web images,
MP4 and WebM video. SVG can be used for logo/icon artwork.

SECURITY NOTES
--------------
- The publishable key is intended for browser use. Database security is enforced by
  Row Level Security policies in SETUP.sql.
- NEVER put a Supabase service_role/secret key or database password in config.js,
  index.html, script.js, GitHub, or any public website file.
- The database password appeared in the supplied PDF. If it is a real active password,
  change/rotate it in Supabase Database Settings before production use.
- Use a strong unique admin password and enable MFA for the Supabase account.
- The public website can read site content/media and submit feedback. Only the user
  UUID explicitly inserted into admin_users can administer content and view feedback.
- Public storage bucket means uploaded website assets can be viewed publicly. Do not
  upload private documents or personal files to this bucket.
- Feedback is public-submission data. Add CAPTCHA/rate limiting before promoting the
  form widely to reduce spam.

IMPORTANT LIMITATIONS
---------------------
- The PDF provided no admin login credentials, logo artwork, hero slides, About photo,
  or gallery assets. These are added after login from the Admin Dashboard.
- This package uses Supabase Auth for administrator login; it does not create a
  hard-coded username/password in the website.
