#!/bin/bash
cd "$(dirname "$0")"
echo "Publishing the Astrology Corner server fix (Ask, daily readings, saving votes) ..."
npx --yes firebase-tools deploy --only functions:astroAsk,functions:astroToday,functions:astroDaily,functions:astroSync,firestore:rules --project our-local-life
echo
echo "Done. You can close this window."
read -n 1 -s -r -p "Press any key to close"
