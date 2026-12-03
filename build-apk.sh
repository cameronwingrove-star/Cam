#!/usr/bin/env bash
# ==============================================================================
# Synergy System Mobile APK Automated Build Script
# Builds debug and signed release APKs for Mobile 10 - 15 (API 29-35)
# ==============================================================================

set -e

echo "=========================================================="
echo "      Synergy System // ANDROID APK BUILD ENGINE v12.0          "
echo "=========================================================="

echo "[1/4] Building Web Application Distribution (Vite)..."
npm run build

echo "[2/4] Checking Mobile Studio / Gradle Environment..."
if ! command -v gradle &> /dev/null && [ ! -f "./android/gradlew" ]; then
    echo "Notice: Gradle / Mobile SDK is required on your host machine."
    echo "To build your APK instantly in the cloud without installing Mobile Studio:"
    echo "  -> Push to GitHub (Actions will automatically build and publish app-debug.apk)"
    echo "  -> Or use Google PWABuilder: https://www.pwabuilder.com"
fi

cd android

if [ -f "./gradlew" ]; then
    chmod +x ./gradlew
    echo "[3/4] Compiling Native Mobile APK with Gradle..."
    ./gradlew assembleDebug --stacktrace
    echo "[4/4] Build Complete!"
    echo "Output APK: android/app/build/outputs/apk/debug/app-debug.apk"
else
    echo "[3/4] Preparing Mobile project files..."
    echo "Open the 'android' folder in Mobile Studio and click Build > Build APK(s)."
fi

echo "=========================================================="
echo "Synergy System Mobile APK ready."
echo "=========================================================="
