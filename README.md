# ViaVoz — App Android Nativa (.apk) de Traducción y Estudio Offline (Español ↔ Inglés / Chino)

Aplicación nativa para Android (**ViaVoz.apk**, compilada con Capacitor y GitHub Actions) para traducir voz, texto y carteles con cámara de español a inglés y chino simplificado (con Pinyin y audio), aprender con 60 unidades guiadas con **Prof. Oliver** y **Profa. Mei Lin**, cuentos interactivos, modo Solo Audio (Podcast), y funcionar sin internet.

## Cómo generar e instalar tu APK nativo desde GitHub

### 1. Sube el código a tu repositorio de GitHub

```bash
git init
git add .
git commit -m "ViaVoz Android APK"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/viavoz.git
git push -u origin main
```

### 2. Descarga `ViaVoz.apk` directo en tu celular

Cada vez que haces `git push` a `main`, el flujo `.github/workflows/android-apk.yml` compila automáticamente el paquete nativo Android con:
- Motor nativo de **voz y micrófono Android** (`@capacitor-community/text-to-speech` y `@capacitor-community/speech-recognition`).
- **Accesos directos nativos** al mantener pulsado el ícono de ViaVoz (**Traducir Foto**, **Conversación**, **Emergencia**).
- Soporte nativo para el **botón Atrás** de Android e ícono oficial de ViaVoz.

Para instalarlo en tu teléfono:
1. En tu repositorio de GitHub, entra a **Releases** (o abre la pestaña **APK / Offline** dentro de la app).
2. Descarga **`ViaVoz.apk`** directamente y tócalo para instalarlo en Android.
3. Si luego haces cambios y subes otra versión a GitHub, solo descarga el nuevo `ViaVoz.apk` e instálalo encima sin desinstalar el anterior para conservar tu progreso, racha y frases favoritas.

> **Nota sobre voces y modo sin conexión:** Dentro de ViaVoz, ve a **APK y Offline** y descarga el paquete offline completo con Wi-Fi; además, en **Ajustes de Android → Sistema → Síntesis de voz**, asegúrate de tener descargadas las voces de **Inglés** y **Chino (China)**.

### 3. Opciones recomendadas en GitHub (IA en el APK y firma Release)

- **IA en línea desde el APK:** Si publicas el servidor web en Cloud Run/HTTPS, puedes guardar su URL en GitHub (**Settings → Secrets and variables → Actions → Variables → `VITE_API_BASE_URL`**) o pegarla directo dentro de **APK y Offline → Servidor IA en línea** en tu celular.
- **Firma Release (opcional):** Si quieres firmar tu APK con tu propia llave para futuras actualizaciones, agrega estos **Secrets** en Actions: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD`. Si no los configuras, GitHub compila automáticamente un APK listo para instalar.

## Desarrollo local

```bash
npm install
cp .env.example .env   # Opcional: agrega tu GEMINI_API_KEY para respuestas con IA en línea
npm run dev
```
