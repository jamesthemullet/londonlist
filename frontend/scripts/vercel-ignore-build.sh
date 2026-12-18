#!/usr/bin/env bash
# Vercel "Ignored Build Step": exit 0 skips the build, exit 1 runs it.
# Paths are relative to the Vercel project's root directory.
#
# The site now runs on Cloudflare Workers. The Vercel project only redirects
# londonlist.vercel.app there (see vercel.json), so it only needs a new build
# when vercel.json changes. Skipped builds still pass the required Vercel check.
if git diff HEAD^ HEAD --quiet -- vercel.json; then
  echo "Site is on Cloudflare; vercel.json unchanged: skipping build."
  exit 0
fi

echo "vercel.json changed: building to update the redirect."
exit 1
