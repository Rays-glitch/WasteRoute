# WasteRoute mobile

Standalone Expo / React Native companion app for the existing WasteRoute Laravel
API. It uses the website's visual identity and the same database-backed accounts
and `/api/v1` API:

- **Households:** create an account, sign in, edit household details, follow
  collection schedules and live collector locations, submit and track waste
  reports, find MRFs and directions, and play XP/eco-point segregation games.
- **MENRO:** manage collection schedules and collector assignments, manage MRF
  locations, and approve or reject household reports.
- **Collectors:** view assigned routes, optionally share foreground GPS
  location, and mark assigned collections complete.

Household registration creates the account and household profile in Laravel.
MENRO and collector accounts are staff accounts created through the existing
system; sign in with those same credentials.

## Run on a phone

1. Install [Expo Go](https://expo.dev/go) on the Android or iOS device.
2. From the repository's `backend` directory, run the database migrations once
   and start Laravel so a phone on the LAN can reach it:

   ```sh
   php artisan migrate
   php artisan serve --host 0.0.0.0 --port 8000
   ```

   Make sure the database service is running and allow TCP port 8000 through
   the local firewall. Do not close this terminal while using the app.
3. In a second terminal, start Expo from `mobile`:

   ```sh
   npm install
   npm start -- --lan
   ```

4. Scan the Expo CLI QR code with Expo Go. In development, the mobile app uses
   the current host address from Expo to reach Laravel on port 8000, so a
   changed Wi-Fi IP does not require editing `.env`.

For a physical phone, keep it and the computer on the same reachable Wi-Fi.
You can test the API first by opening
`http://<computer-LAN-IP>:8000/api/v1/locations/barangays` in the phone browser.
It should show a JSON response containing the barangay list.

The website and mobile app use the same `/api/v1` JWT bearer-token contract.
Registration and profile, report, schedule, MRF, game, and collector updates are
sent to Laravel and saved there. The mobile app stores the session token with
Expo SecureStore; passwords are only sent to the login or registration API and
are not saved by the app. For a production build, set `EXPO_PUBLIC_API_URL` to the public API URL. Do not
put credentials or production secrets in `EXPO_PUBLIC_*` variables.

Collector location sharing is opt-in and runs while the app is in use. It stops
when the collector stops sharing or completes the collection.

## Deep links and production QR

The app registers the `wasteroute://` URL scheme. The Expo QR is for local
development in Expo Go. A QR that opens an installed production app needs a
published Android/iOS build and a public HTTPS app-link domain (or a QR with
the app's custom-scheme URL); it cannot be finalized until the app distribution
and domain are chosen.
