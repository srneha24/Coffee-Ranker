# Coffee Ranker Frontend

The frontend is a mobile-first Expo application built with React Native and
Expo Router. It supports Android.

## Requirements

- Node.js and npm
- The Coffee Ranker API running at an address reachable from the app
- For Android device testing, the relevant emulator or device tooling

## Setup

From this directory, install the dependencies from the lockfile:

```bash
npm ci
```

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the API base URL.
The example uses `http://127.0.0.1:8000`. For a physical device, use the
development computer's LAN address instead of `127.0.0.1`, since loopback on a phone points to the phone itself.

## Run

Start the Expo development server:

```bash
npm start
```

Or launch a target directly:

```bash
npm run android
npm run ios
npm run web
```

## Checks

```bash
npm run lint
npx tsc --noEmit
```
