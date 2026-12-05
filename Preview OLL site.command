#!/bin/bash
# Pulls the live site first (so nothing published elsewhere gets overwritten),
# then puts it on a private preview link for 1 day. Production stays untouched.
cd "$(dirname "$0")"
echo "0/4  Deploying the calendar helper (first time can take ~3 minutes)..."
npx --yes firebase-tools deploy --only functions,firestore --project our-local-life || { echo "Calendar helper failed. Copy the error above to Claude."; read -n 1; exit 1; }
echo "1/4  Pulling the live site..."
python3 scripts/pull_firebase_hosting.py || { echo "Pull failed. Stopping."; read -n 1; exit 1; }
echo "2/4  Merging..."
rsync -a --exclude astrology/ --exclude privacy.html --exclude earneroo/ --exclude hire-your-kids/ --exclude assets/js/ghl-forms.js --exclude firebase.json --exclude firestore.rules _firebase-live-sync/ ./
echo "3/4  Fixing blog links..."
node scripts/fix_blog_links.cjs
echo "4/4  Making the preview link..."
npx --yes firebase-tools hosting:channel:deploy preview --expires 1d --project our-local-life
echo
echo "Open the preview link above and add /earneroo to the end."
echo "If it looks right, double-click 'Deploy OLL site.command' to publish."
read -n 1 -s -r -p "Press any key to close"
