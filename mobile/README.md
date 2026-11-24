# WasteRoute mobile

Expo Go opens the same responsive WasteRoute frontend used on the laptop, inside
a native WebView. This keeps the mobile QR on the current website pages and
layout. The previous native React Native screens are still available from the
WebView error screen with **Buksan ang native app**. Both versions use the same
Laravel API and database-backed accounts:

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
   npm.cmd start -- --clear --lan
   ```

4. In a separate terminal, start the website from `frontend`:

   ```sh
   npm run dev
   ```

5. Scan the **new** Expo CLI QR code with Expo Go. The Expo app derives the
   laptop's LAN address from the QR connection and opens its Vite website at
   port 5173. If needed, set `EXPO_PUBLIC_WEB_URL=http://<computer-LAN-IP>:5173`
   in `mobile/.env`, then restart Expo with `--clear`.

LAN mode does not require an Expo account, but the phone and computer must be
able to reach each other over Wi-Fi. If Windows Firewall blocks Metro, allow
inbound TCP port 8081 from the local subnet. For a tunnel without an Expo
account, the project includes `@expo/ngrok`; start it with
`npm.cmd start -- --clear --tunnel ngrok`. Some school networks block ngrok
tunnels too. In that case, use LAN mode on an accessible Wi-Fi or hotspot.

Expo Go must be able to reach Vite on port 5173. During development, Vite
forwards `/api` requests to Laravel on the same laptop, so the phone does not
need direct access to port 8000. Keep Laravel running on port 8000. If the phone
cannot open the Vite site, the Wi-Fi may block devices from reaching the laptop;
try a personal hotspot or a Wi-Fi network that allows device-to-device access.
A Metro tunnel by itself does not tunnel the Vite site.

For a physical phone, keep it and the computer on the same reachable Wi-Fi.
You can test the API first by opening
`http://<computer-LAN-IP>:5173/api/v1/locations/barangays` in the phone browser.
Vite should proxy it to Laravel and show a JSON response containing the barangay list.

## Open the website directly in a phone browser

From the `frontend` directory, start Vite with `npm run dev`. The Vite server
listens on all network interfaces at port 5173, so open
`http://<computer-LAN-IP>:5173` in the phone browser. Keep the phone and
computer on the same Wi-Fi and allow TCP port 5173 through the computer
firewall. During local development, Vite proxies API requests to Laravel on the
laptop, which must be running on port 8000.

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
