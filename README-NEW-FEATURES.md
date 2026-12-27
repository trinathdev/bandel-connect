# Bandel Connect — Complete Website Update

This package keeps the existing website files and adds:
- Emergency Alert (`emergency-alert.html`)
- Village Voting Poll (`village-poll.html`)
- Volunteer Team (`volunteer-team.html`)

## 1. Deploy the website ZIP
Upload this ZIP to the root of the existing GitHub repository `trinathdev/bandel-connect` and commit it. The repository already contains a GitHub Actions workflow that watches for `bandel-connect-professional-redesign*.zip`, extracts the website files and commits them. This package uses that expected ZIP filename.

If the workflow does not run automatically, open GitHub -> Actions -> `Unpack Bandel Connect ZIP` -> Run workflow.

## 2. Run the database SQL once
Open Supabase Dashboard -> SQL Editor. Open `new-features-setup.sql` from this package, copy the complete SQL and run it once.

The SQL creates the new tables, indexes, Row Level Security policies and notification triggers. It does not drop or replace existing website tables or Edge Functions.

## Feature access
- All approved Bandel members can view emergency alerts, polls and volunteer activities.
- Main Admin and Sub Admin (profile roles `admin` and `sub_admin`) can publish alerts, create/close polls and publish/complete volunteer activities.
- Each member can vote only once in each poll. Vote totals are shown without exposing individual voter identities.
- Each member can join a volunteer activity once.
- New alerts, polls and volunteer activities create in-app notifications for other approved members and attempt push delivery through the existing `bandel_send_push` function.

## Existing website
All files from the uploaded website ZIP are retained. The homepage now includes the three new feature links, and the notification page recognizes the new notification types. `auth.js` also returns the member's saved language and role to feature pages.


Permissions update: every approved Bandel member can create Emergency Alerts, Village Polls, and Volunteer Activities. Every approved member can vote and join volunteer activities. Only the Main Admin (role=admin) can permanently delete these records; poll votes and volunteer signups are removed by their foreign-key cascades. Each post displays the creator's profile name and database creation date/time.
