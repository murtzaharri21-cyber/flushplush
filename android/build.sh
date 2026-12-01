#!/bin/bash
cd "$(dirname "$0")"
export JAVA_HOME=/home/user/tools/jdk21
export ANDROID_HOME=/home/user/tools/android-sdk
export ANDROID_SDK_ROOT=$ANDROID_HOME
export PATH=/home/user/tools/node22/bin:$JAVA_HOME/bin:$PATH
./gradlew --no-daemon --console=plain bundleRelease assembleRelease > /tmp/gradle.log 2>&1
echo "exit $?" >> /tmp/gradle.log
