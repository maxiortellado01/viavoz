import fs from 'fs';
import path from 'path';

const resDir = path.resolve('android/app/src/main/res');
const resXmlDir = path.join(resDir, 'xml');
const resValuesDir = path.join(resDir, 'values');
const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');

fs.mkdirSync(resXmlDir, {recursive: true});
fs.mkdirSync(resValuesDir, {recursive: true});

// 1. Android App Shortcuts (long-press app icon)
const shortcutsXml = `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
  <shortcut
    android:shortcutId="viavoz_ocr"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/shortcut_ocr_short"
    android:shortcutLongLabel="@string/shortcut_ocr_long">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="com.viavoz.app"
      android:targetClass="com.viavoz.app.MainActivity"
      android:data="viavoz://shortcut/ocr" />
  </shortcut>
  <shortcut
    android:shortcutId="viavoz_conversation"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/shortcut_conv_short"
    android:shortcutLongLabel="@string/shortcut_conv_long">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="com.viavoz.app"
      android:targetClass="com.viavoz.app.MainActivity"
      android:data="viavoz://shortcut/conversation" />
  </shortcut>
  <shortcut
    android:shortcutId="viavoz_emergency"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/shortcut_emerg_short"
    android:shortcutLongLabel="@string/shortcut_emerg_long">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="com.viavoz.app"
      android:targetClass="com.viavoz.app.MainActivity"
      android:data="viavoz://shortcut/emergency" />
  </shortcut>
</shortcuts>
`;
fs.writeFileSync(path.join(resXmlDir, 'shortcuts.xml'), shortcutsXml, 'utf8');

const shortcutStringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="shortcut_ocr_short">Traducir Foto</string>
  <string name="shortcut_ocr_long">Traducir cartel o menú con cámara</string>
  <string name="shortcut_conv_short">Conversación</string>
  <string name="shortcut_conv_long">Modo intérprete Ida y Vuelta</string>
  <string name="shortcut_emerg_short">Emergencia</string>
  <string name="shortcut_emerg_long">Abrir tarjeta de emergencia offline</string>
</resources>
`;
fs.writeFileSync(
  path.join(resValuesDir, 'viavoz_shortcuts.xml'),
  shortcutStringsXml,
  'utf8',
);

// 2. Native Android Launcher Icons & Dark Background
const icon192 = path.resolve('public/pwa-192x192.png');
const icon512 = path.resolve('public/pwa-512x512.png');
const mipmapBuckets = [
  'mipmap-mdpi',
  'mipmap-hdpi',
  'mipmap-xhdpi',
  'mipmap-xxhdpi',
  'mipmap-xxxhdpi',
];

for (const bucket of mipmapBuckets) {
  const bucketDir = path.join(resDir, bucket);
  fs.mkdirSync(bucketDir, {recursive: true});
  const srcIcon =
    bucket === 'mipmap-xxxhdpi' && fs.existsSync(icon512)
      ? icon512
      : fs.existsSync(icon192)
        ? icon192
        : null;
  if (srcIcon) {
    for (const stale of [
      'ic_launcher.webp',
      'ic_launcher_round.webp',
      'ic_launcher_foreground.webp',
    ]) {
      const stalePath = path.join(bucketDir, stale);
      if (fs.existsSync(stalePath)) {
        fs.rmSync(stalePath, {force: true});
      }
    }
    fs.copyFileSync(srcIcon, path.join(bucketDir, 'ic_launcher.png'));
    fs.copyFileSync(srcIcon, path.join(bucketDir, 'ic_launcher_round.png'));
    fs.copyFileSync(srcIcon, path.join(bucketDir, 'ic_launcher_foreground.png'));
  }
}

fs.writeFileSync(
  path.join(resValuesDir, 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0B1120</color>
</resources>
`,
  'utf8',
);

// 3. Patch AndroidManifest.xml with required permissions, shortcuts & deep link
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');

  const permissions = [
    'android.permission.RECORD_AUDIO',
    'android.permission.CAMERA',
    'android.permission.MODIFY_AUDIO_SETTINGS',
  ];

  for (const perm of permissions) {
    if (!xml.includes(perm)) {
      xml = xml.replace(
        '<application',
        `<uses-permission android:name="${perm}" />\n    <application`,
      );
    }
  }

  if (!xml.includes('<queries>')) {
    const queriesBlock = `    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="https" />
        </intent>
        <intent>
            <action android:name="android.support.customtabs.action.CustomTabsService" />
        </intent>
    </queries>
    <application`;
    xml = xml.replace('<application', queriesBlock);
  }

  if (!xml.includes('android.app.shortcuts')) {
    xml = xml.replace(
      '</activity>',
      `            <meta-data
                android:name="android.app.shortcuts"
                android:resource="@xml/shortcuts" />
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="viavoz" android:host="shortcut" />
            </intent-filter>
        </activity>`,
    );
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
}

// 4. Bump Android versionCode and versionName from GitHub build number
const appGradlePath = path.resolve('android/app/build.gradle');
const rawBuild = Number(process.env.VITE_APK_BUILD || '1');
const buildNumber =
  Number.isFinite(rawBuild) && rawBuild >= 1 ? Math.floor(rawBuild) : 1;

if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${buildNumber}`);
  gradle = gradle.replace(
    /versionName\s+"[^"]+"/,
    `versionName "1.0.${buildNumber}"`,
  );
  fs.writeFileSync(appGradlePath, gradle, 'utf8');
}

console.log(
  `Configured Android native launcher icons, permissions (MIC/CAMERA), App Shortcuts, and version 1.0.${buildNumber} (code ${buildNumber}).`,
);
