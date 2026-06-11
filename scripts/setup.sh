#!/usr/bin/env bash
# One-time setup: creates build cache dirs on MacieExternal and loads the LaunchAgent.
# Run: bash scripts/setup.sh

set -e

VOLUME="/Volumes/MacieExternal"
AGENT_PLIST="$HOME/Library/LaunchAgents/com.user.buildenv.plist"

echo "==> Checking external volume..."
if [ ! -d "$VOLUME" ]; then
  echo "ERROR: $VOLUME not mounted. Connect the external drive and try again."
  exit 1
fi

echo "==> Creating build cache directories on $VOLUME..."
mkdir -p "$VOLUME/tmp" "$VOLUME/.gradle" "$VOLUME/.cocoapods" "$VOLUME/metro-cache"
echo "    $VOLUME/tmp"
echo "    $VOLUME/.gradle"
echo "    $VOLUME/.cocoapods"
echo "    $VOLUME/metro-cache"

echo "==> Loading LaunchAgent (sets env vars for GUI apps like Xcode)..."
if launchctl list com.user.buildenv 2>/dev/null | grep -q '"Label"'; then
  launchctl unload "$AGENT_PLIST" 2>/dev/null || true
fi
launchctl load "$AGENT_PLIST"
echo "    Loaded $AGENT_PLIST"

echo ""
echo "==> Active environment variables (GUI processes):"
echo "    TMPDIR          = $(launchctl getenv TMPDIR 2>/dev/null || echo '(not set)')"
echo "    GRADLE_USER_HOME= $(launchctl getenv GRADLE_USER_HOME 2>/dev/null || echo '(not set)')"
echo "    CP_HOME_DIR     = $(launchctl getenv CP_HOME_DIR 2>/dev/null || echo '(not set)')"

echo ""
echo "==> IMPORTANT: Add the following block to ~/.zshrc so terminal builds also"
echo "    use the external volume (run 'source ~/.zshrc' after editing):"
echo ""
cat <<'EOF'
# Build cache on external drive
if [ -d "/Volumes/MacieExternal" ]; then
  export TMPDIR=/Volumes/MacieExternal/tmp
  export GRADLE_USER_HOME=/Volumes/MacieExternal/.gradle
  export CP_HOME_DIR=/Volumes/MacieExternal/.cocoapods
  export METRO_CACHE_DIR=/Volumes/MacieExternal/metro-cache
  export GRADLE_OPTS="-Djava.io.tmpdir=/Volumes/MacieExternal/tmp"
fi
EOF

echo ""
echo "Setup complete. Run 'make ios' or 'make android' to build."
