#!/bin/bash
cd "$(dirname "$0")"
echo "Publishing the Earneroo calendar fix (icsProxy) ..."
npx --yes firebase-tools deploy --only functions:icsProxy --project our-local-life
echo
if command -v gcloud >/dev/null 2>&1; then
  echo "Keeping the calendar link public ..."
  gcloud run services update icsproxy --region us-central1 --project our-local-life --no-invoker-iam-check
else
  echo "If calendar sync says 403/forbidden afterwards, tell Claude (one Cloud Shell command fixes it)."
fi
echo
echo "Done. You can close this window."
read -n 1 -s -r -p "Press any key to close"
