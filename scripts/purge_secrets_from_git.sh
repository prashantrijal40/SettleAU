#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════════
# SettleAU — Purge .env from Git history
# ═══════════════════════════════════════════════════════════════════════
#
# CONFIRMED: `backend/.env` with production secrets was committed in:
#   - 50852ccd (2026-04-30)
#   - e81c6dd0 (2026-04-28)
#
# This script uses git-filter-repo to permanently remove the file from
# ALL branches, tags, and reflog entries.
#
# ⚠️  PREREQUISITES:
#   1. Install git-filter-repo:  pip install git-filter-repo
#   2. Coordinate with ALL team members — they must re-clone after this.
#   3. Back up the repository first.
#   4. ROTATE ALL SECRETS FIRST — removing from history does NOT revoke
#      access. The keys are already compromised.
#
# ⚠️  SECRETS TO ROTATE BEFORE RUNNING:
#   - Django SECRET_KEY
#   - AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY
#   - GOOGLE_CLIENT_SECRET
#   - FACEBOOK_APP_SECRET
#   - GOOGLE_API_KEY (Gemini)
#   - SENDGRID_API_KEY (if present)
#   - Any database passwords in the file
#
# ═══════════════════════════════════════════════════════════════════════

set -euo pipefail

echo "═══════════════════════════════════════════════════"
echo " SettleAU — Git History Secret Purge"
echo "═══════════════════════════════════════════════════"
echo ""
echo "⚠️  This will REWRITE Git history."
echo "    All team members must re-clone afterwards."
echo ""

# Verify git-filter-repo is installed
if ! command -v git-filter-repo &> /dev/null; then
    echo "❌ git-filter-repo not found."
    echo "   Install with: pip install git-filter-repo"
    exit 1
fi

# Confirm we're in the repo root
if [ ! -d ".git" ]; then
    echo "❌ Run this from the repository root."
    exit 1
fi

echo "📋 Files that will be purged from history:"
echo "   - backend/.env"
echo "   - backend/db.sqlite3"
echo "   - marketplace_backup.dump"
echo ""

read -p "Continue? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "Aborted."
    exit 0
fi

echo ""
echo "🔄 Running git-filter-repo..."

git filter-repo \
    --invert-paths \
    --path backend/.env \
    --path backend/db.sqlite3 \
    --path marketplace_backup.dump \
    --force

echo ""
echo "✅ History rewritten. Files purged from all commits."
echo ""
echo "📌 Next steps:"
echo "   1. Force-push: git push --force --all && git push --force --tags"
echo "   2. All team members must re-clone the repository"
echo "   3. Verify purge: git log --all -- backend/.env"
echo "      (should return empty)"
echo ""
echo "🔑 Don't forget: ROTATE ALL COMPROMISED SECRETS!"
