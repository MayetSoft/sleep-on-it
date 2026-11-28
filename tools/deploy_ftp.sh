#!/usr/bin/env bash
# Uploads the site to an FTP account over FTPS (TLS on both the control and data connections).
#
# Needs: lftp, and three environment variables:
#   FTP_HOST        server name (it must match the server's TLS certificate)
#   FTP_USER        FTP account; its home folder is the site's document root
#   LFTP_PASSWORD   password, read by lftp from the environment so it never appears in a command line
#
# Sends files that are new or changed, and leaves everything else on the server in place.
# docs/, tools/, .github/, git files and README.md stay in the repository.
set -euo pipefail
: "${FTP_HOST:?set FTP_HOST}" "${FTP_USER:?set FTP_USER}" "${LFTP_PASSWORD:?set LFTP_PASSWORD}"
cd "$(dirname "$0")/.."

lftp -c "
set ftp:ssl-force true
set ftp:ssl-protect-data true
set ftp:passive-mode true
set net:max-retries 3
set net:reconnect-interval-base 5
set net:timeout 30
open --env-password -u \"$FTP_USER\" \"$FTP_HOST\"
mirror --reverse --only-newer --no-perms --parallel=4 --verbose=1 \
  --exclude '^\.git/' --exclude '^\.github/' --exclude '^docs/' --exclude '^tools/' \
  --exclude-glob '.git*' --exclude-glob README.md --exclude-glob .DS_Store \
  ./ ./
"
