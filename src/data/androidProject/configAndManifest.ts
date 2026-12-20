import { AndroidProjectFile } from '../../types';

export const configAndManifestFiles: AndroidProjectFile[] = [
  {
    path: 'settings.gradle.kts',
    category: 'Project & Gradle',
    language: 'gradle',
    summary: 'Root Gradle settings defining the YESMIN AI project and app module.',
    content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "YESMIN AI"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    category: 'Project & Gradle',
    language: 'gradle',
    summary: 'Top-level Gradle build file declaring Android, Kotlin, Compose, and KSP plugins.',
    content: `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
    id("com.google.devtools.ksp") version "2.0.21-1.0.27" apply false
}
`,
  },
  {
    path: 'gradle.properties',
    category: 'Project & Gradle',
    language: 'properties',
    summary: 'Standard AndroidX and Kotlin Gradle JVM configuration.',
    content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
  },
  {
    path: 'local.properties.example',
    category: 'Project & Gradle',
    language: 'properties',
    summary: 'Copy to local.properties (git-ignored) and insert your Gemini API key securely.',
    content: `# Copy this file to local.properties (never commit local.properties to Git)
sdk.dir=C:\\Users\\YOUR_USER\\AppData\\Local\\Android\\Sdk
GEMINI_API_KEY=your_gemini_api_key_here
`,
  },
  {
    path: '.gitignore',
    category: 'Project & Gradle',
    language: 'properties',
    summary: 'Prevents committing local.properties, keystores, and build artifacts.',
    content: `*.iml
.gradle
/local.properties
/.idea
.DS_Store
/build
/app/build
/captures
.externalNativeBuild
.cxx
*.jks
*.keystore
`,
  },
  {
    path: 'app/build.gradle.kts',
    category: 'Project & Gradle',
    language: 'gradle',
    summary: 'App module Gradle config with Jetpack Compose, Room (KSP), OkHttp, Coroutines, and BuildConfig key loading.',
    content: `import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

val localProperties = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) {
        file.inputStream().use { load(it) }
    }
}

val geminiApiKey = localProperties.getProperty("GEMINI_API_KEY") ?: ""

android {
    namespace = "com.yesmin.ai"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.yesmin.ai"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        buildConfigField("String", "GEMINI_API_KEY", "\\"$geminiApiKey\\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(composeBom)
    androidTestImplementation(composeBom)

    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.activity:activity-compose:1.9.3")

    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")

    // Room Database (local conversation history & reminders)
    val roomVersion = "2.6.1"
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion")
    ksp("androidx.room:room-compiler:$roomVersion")

    // Networking for Gemini API
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.json:json:20240303")

    // Preferences DataStore
    implementation("androidx.datastore:datastore-preferences:1.1.1")

    debugImplementation("androidx.compose.ui:ui-tooling")
}
`,
  },
  {
    path: 'app/proguard-rules.pro',
    category: 'Project & Gradle',
    language: 'properties',
    summary: 'ProGuard keep rules for release builds with OkHttp and Room.',
    content: `-keepattributes Signature
-keepattributes *Annotation*
-keep class com.yesmin.ai.data.local.** { *; }
-dontwarn okhttp3.**
-dontwarn okio.**
`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    category: 'Manifest & Resources',
    language: 'xml',
    summary: 'Declares permissions, package visibility queries, MainActivity, NotificationListenerService, and AccessibilityService.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Core AI & Network -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Voice Assistant -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />

    <!-- Phone Controls (runtime & user-confirmed) -->
    <uses-permission android:name="android.permission.CALL_PHONE" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="com.android.alarm.permission.SET_ALARM" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Optional hardware features -->
    <uses-feature android:name="android.hardware.camera" android:required="false" />
    <uses-feature android:name="android.hardware.camera.flash" android:required="false" />
    <uses-feature android:name="android.hardware.telephony" android:required="false" />
    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <!-- Package visibility for launching apps, YouTube, music & SMS (Android 11+) -->
    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" />
        </intent>
        <intent>
            <action android:name="android.intent.action.SENDTO" />
            <data android:scheme="smsto" />
        </intent>
        <intent>
            <action android:name="android.media.action.MEDIA_PLAY_FROM_SEARCH" />
        </intent>
        <package android:name="com.google.android.youtube" />
        <package android:name="com.spotify.music" />
        <package android:name="com.whatsapp" />
    </queries>

    <application
        android:name=".YesminApplication"
        android:allowBackup="false"
        android:icon="@android:drawable/ic_btn_speak_now"
        android:label="@string/app_name"
        android:roundIcon="@android:drawable/ic_btn_speak_now"
        android:supportsRtl="true"
        android:theme="@style/Theme.YesminAI"
        tools:targetApi="35">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize"
            android:theme="@style/Theme.YesminAI">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Explicit opt-in Notification Listener Service -->
        <service
            android:name=".services.YesminNotificationListener"
            android:exported="false"
            android:label="@string/notification_service_label"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

        <!-- Explicit opt-in Accessibility Service -->
        <service
            android:name=".services.YesminAccessibilityService"
            android:exported="false"
            android:label="@string/accessibility_service_label"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/accessibility_service_config" />
        </service>
    </application>
</manifest>
`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    category: 'Manifest & Resources',
    language: 'xml',
    summary: 'String resources and transparent service permission descriptions.',
    content: `<resources>
    <string name="app_name">YESMIN AI</string>
    <string name="notification_service_label">YESMIN AI Notification Reader</string>
    <string name="accessibility_service_label">YESMIN AI Screen Assistant</string>
    <string name="accessibility_service_description">Allows YESMIN AI to perform transparent, user-approved screen actions such as scrolling, navigating back, or opening the notification shade when you explicitly ask.</string>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    category: 'Manifest & Resources',
    language: 'xml',
    summary: 'Base dark obsidian theme matching Compose edge-to-edge UI.',
    content: `<resources>
    <style name="Theme.YesminAI" parent="android:Theme.Material.NoActionBar">
        <item name="android:windowBackground">#05070E</item>
        <item name="android:statusBarColor">#05070E</item>
        <item name="android:navigationBarColor">#05070E</item>
    </style>
</resources>
`,
  },
  {
    path: 'app/src/main/res/xml/accessibility_service_config.xml',
    category: 'Manifest & Resources',
    language: 'xml',
    summary: 'Scoped AccessibilityService configuration with transparent description.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagDefault"
    android:canRetrieveWindowContent="false"
    android:description="@string/accessibility_service_description"
    android:notificationTimeout="100" />
`,
  },
  {
    path: 'README_BUILD_APK.md',
    category: 'Build Guide',
    language: 'markdown',
    summary: 'Step-by-step instructions to open, configure, build, and generate an Android APK.',
    content: `# YESMIN AI — Android Studio Build & APK Guide

**Package Name:** \`com.yesmin.ai\`  
**Min SDK:** Android 8.0 (API 26) · **Target SDK:** Android 15 (API 35)  
**Architecture:** Kotlin · Jetpack Compose · MVVM · Room · OkHttp · Android Speech APIs

---

## 1. Open the Project in Android Studio

1. Unzip \`YESMIN-AI-Android.zip\` to a local folder.
2. Open **Android Studio** (Ladybug 2024.2 or newer recommended).
3. Select **File → Open** and pick the extracted \`YESMIN-AI\` folder.
4. Wait for Gradle Sync to finish downloading Compose, Room, and OkHttp dependencies.

## 2. Configure Your Gemini API Key Securely

1. In the project root, copy \`local.properties.example\` to \`local.properties\` (or edit the \`local.properties\` Android Studio creates automatically).
2. Add this line at the bottom:

\`\`\`properties
GEMINI_API_KEY=your_actual_gemini_api_key
\`\`\`

3. Sync Gradle (**File → Sync Project with Gradle Files**).
4. **Security Note:** \`local.properties\` is already listed in \`.gitignore\`. For a public Play Store release, route Gemini calls through your own backend server instead of embedding a key inside the APK.

## 3. Run on a Physical Android Device or Emulator

1. Enable **Developer Options** and **USB Debugging** on your Android phone.
2. Connect via USB (or pick an emulator with Google Play & microphone enabled).
3. Press **Run (▶)**.
4. Grant **Microphone** permission when prompted to use voice input and wake-phrase listening.

## 4. Enable Optional Sensitive Permissions

YESMIN AI **never** accesses notifications or accessibility actions silently:
- **Notification Reading:** Settings → Apps → Special app access → Notification access → Enable *YESMIN AI Notification Reader*.
- **Accessibility Actions:** Settings → Accessibility → Installed apps → Enable *YESMIN AI Screen Assistant*.
- **Calls & SMS:** Calls ask for confirmation inside the app before dialing. SMS always opens your default SMS app composer (\`ACTION_SENDTO\`) so you press Send yourself.
- **Wi-Fi (Android 10+):** Android blocks third-party apps from silently toggling Wi-Fi; YESMIN transparently opens the native Internet Settings panel (\`Settings.Panel.ACTION_INTERNET_CONNECTIVITY\`).

## 5. Build a Debug APK

From Android Studio menu:
- **Build → Build Bundle(s) / APK(s) → Build APK(s)**

Or from Terminal:

\`\`\`bash
./gradlew assembleDebug
\`\`\`

Your APK will be created at:
\`app/build/outputs/apk/debug/app-debug.apk\`

## 6. Build a Signed Release APK

1. Select **Build → Generate Signed App Bundle or APK**.
2. Choose **APK** → Create a new keystore (keep the \`.jks\` file safe and never commit it to Git).
3. Choose the **release** build variant and finish.
4. Output path: \`app/build/outputs/apk/release/app-release.apk\`.

---

## Troubleshooting

- **Hindi female voice sounds robotic:** Open Android Settings → System → Languages & input → Text-to-speech output → Google Speech Services → Install **Hindi (India)** and **English (India)** voice packs.
- **Wake phrase "Hey Yesmin" pauses in background:** For privacy and Android battery rules, this starter runs wake-phrase detection only while the assistant is open in the foreground with a visible listening indicator.
- **\`GEMINI_API_KEY\` is blank:** Double-check \`local.properties\` has no quotes around the key and re-run Gradle Sync.
`,
  },
];
