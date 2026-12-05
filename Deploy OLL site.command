#!/bin/bash
cd "$(dirname "$0")"
echo "Publishing ourlocallife.com ..."
npx --yes firebase-tools deploy --only hosting --project our-local-life
echo
echo "Done. You can close this window."
read -n 1 -s -r -p "Press any key to close"
