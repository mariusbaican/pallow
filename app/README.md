# Pallow app

Say what's new with a friend. Pallow finds what's worth keeping, you check it, and it remembers.

Built with Expo (React Native). Everything about friends is stored on the phone, in SQLite. When someone has said yes to sorting, the words of one note and the names it may refer to go to a small server, which asks an AI model what's in it. The server stores nothing.

## Run it

```sh
npm install
npm run android                 # first time: builds and installs the development app
PALLOW_AI=sample EXPO_PUBLIC_PALLOW_SERVER=http://localhost:8081 npx expo start
adb reverse tcp:8081 tcp:8081   # lets the phone reach this computer
```

`PALLOW_AI=sample` returns made-up answers, so no key is needed.

## Try the finished app on an Android phone

1. Turn on USB debugging on the phone and connect it.
2. `npm run apk -- http://localhost:8082`
3. `adb install -r dist/pallow.apk && adb reverse tcp:8082 tcp:8082`
4. `npm run server:test`

The phone sorts notes while the cable is connected. Without it, notes are kept and can be sorted later. This uses free AI models, which may store and learn from what they're sent, so **write only made-up notes**.

## The server

`npm run server:build` puts it in `dist/server-app` (one route, `/api/sort`). It runs anywhere Expo API routes do. Settings:

| Name | What it does |
| --- | --- |
| `OPENROUTER_API_KEY` or `PALLOW_AI_KEY` | Key for the AI service |
| `PALLOW_AI_MODELS` | Models to use, separated by commas, tried in order |
| `PALLOW_AI_URL` | Another service with the OpenAI chat format |
| `PALLOW_AI_EXTRA` | Extra model settings as JSON. `{"reasoning":{"enabled":false}}` makes thinking models ten times faster |
| `PALLOW_AI_JSON=object` | For services without JSON schema support |
| `PALLOW_AI_TIMEOUT` | Milliseconds before giving up (40000) |
| `PALLOW_LIMIT` | Notes per address in ten minutes (40) |
| `PALLOW_AI_MAY_KEEP_NOTES=yes` | Allows OpenRouter services that store notes. Never for real users |

The app is told two things when it's built: `EXPO_PUBLIC_PALLOW_SERVER`, the server's address, and `EXPO_PUBLIC_PALLOW_AI_NAME`, the AI company named in the consent and privacy pages. **The name must match the service the server really uses.**

### Model choice

Tested in December 2026 with made-up notes in English and Romanian: `nvidia/nemotron-3.5-super-vl:free` with thinking turned off got people, facts, dates and corrections right in 1 to 9 seconds. The other free models were too busy to test properly or too slow. Before launch, repeat the test with a paid model that keeps nothing, such as a small Mistral model (EU company, about $0.10 per 1,000 notes).

## Checks

```sh
npm run typecheck && npm run lint && npm test
```

## Where things are

- `src/app` pages, `src/screens` the larger ones, `src/components` shared parts
- `src/db` the database and everything that reads or writes it
- `src/services` notifications, calendar, widget, backup, and sending notes to be sorted
- `src/server` the sorting server, its prompt and its limits
- `src/utils/names.ts` decides who a note means. If two friends fit, the app asks
- `scripts/make-art.py` draws the cushions, sofa and icons (`npm run art`)

## Before Google Play

- A signing key of your own (the test build uses a shared test key)
- The server online, with a paid model that doesn't store notes
- The privacy text checked by a lawyer, and `hello@pallow.app` working
- An iPhone version hasn't been built or tested. The widget is Android only
