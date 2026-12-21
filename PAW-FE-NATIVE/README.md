# Pawssible Native

Standalone Expo and React Native pet owner app, separated from `PAW-FE-REACT`. It uses Pawssible's logo and warm cream, orange, and brown styling and connects to the same SQLite API as the web project. It does not use seeded prototype listings or store pet and booking records in local storage.

## Run the app

Start the API in one PowerShell window from the web project:

```powershell
cd "C:\Users\RHAMT Evangelista\Documents\Projects\PAWSSIBLE\PAW-FE-REACT"
node .\server\api.mjs
```

Start Expo in another PowerShell window:

```powershell
cd "C:\Users\RHAMT Evangelista\Documents\Projects\PAWSSIBLE\PAW-FE-NATIVE"
npm start
```

Scan the QR code with Expo Go on Android. For an Android emulator, the API defaults to `http://10.0.2.2:8787`. For a physical phone, create `.env` from `.env.example`, set `EXPO_PUBLIC_API_URL` to the computer's LAN IP, and start the API with `$env:PAWSSIBLE_HOST='0.0.0.0'` so the phone can reach it. Allow port 8787 through the computer's firewall on private networks.

## Owner workflows

- Register and sign in; the access token is stored using Expo SecureStore.
- Browse verified providers and services from the shared API.
- Add, list, and delete pet profiles in the shared database.
- Check provider hours and book a service, pet, date, time, and note.
- View appointment statuses and cancel eligible future appointments.
- View account notifications.

The shared API does not yet send email verification or password-reset messages, and the provider/admin web portals are still being connected. The app requires the API to be running and contains no permanent mock provider or appointment data.

## Checks

```powershell
npm run typecheck
npm run lint
npx expo export --platform android
```
