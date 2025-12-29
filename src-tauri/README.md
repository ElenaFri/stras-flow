# Stras' Flow - Application Desktop Tauri

Cette application Tauri permet d'exécuter Stras' Flow comme application desktop native pour Windows, Linux et macOS.

## Prérequis

### Pour tous les systèmes
- [Node.js](https://nodejs.org/) (v20 ou supérieur)
- [Rust](https://www.rust-lang.org/tools/install) (dernière version stable)

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev \
  build-essential \
  curl \
  wget \
  file \
  libxdo-dev \
  libssl-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev
```

### Windows
- [Microsoft Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
- [WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) (généralement déjà installé sur Windows 10/11)

### macOS
- Xcode Command Line Tools: `xcode-select --install`

## Construction locale

### Méthode simple (recommandée)
```bash
# Depuis la racine du projet
./scripts/build-tauri.sh
```

### Méthode manuelle
```bash
# 1. Construire le frontend
cd web
npm ci
npm run build

# 2. Copier le build dans dist/
cd ..
mkdir -p dist
cp -r web/build/client/* dist/

# 3. Construire l'application Tauri
cd src-tauri
cargo tauri build
```

## Développement

Pour lancer l'application en mode développement :

```bash
# S'assurer que le serveur de dev du frontend tourne
cd web
npm run dev

# Dans un autre terminal, lancer Tauri
cd src-tauri
cargo tauri dev
```

## Artefacts de build

Après la construction, les exécutables et installeurs sont disponibles dans :

### Windows
- **MSI**: `src-tauri/target/release/bundle/msi/`
- **NSIS (exe)**: `src-tauri/target/release/bundle/nsis/`

### Linux
- **DEB**: `src-tauri/target/release/bundle/deb/`
- **AppImage**: `src-tauri/target/release/bundle/appimage/`

### macOS
- **DMG**: `src-tauri/target/release/bundle/dmg/`
- **App bundle**: `src-tauri/target/release/bundle/macos/`

## GitHub Actions

Le workflow `.github/workflows/build-tauri.yml` construit automatiquement l'application pour les trois plateformes :

- **Push sur main/develop** : Build automatique avec artefacts disponibles pendant 30 jours
- **Pull Request** : Build de validation
- **Tags v*** : Build + création d'une release GitHub avec tous les artefacts

### Créer une release

```bash
git tag v1.0.0
git push origin v1.0.0
```

Cela déclenchera automatiquement :
1. Construction pour Windows, Linux et macOS
2. Création d'une release GitHub
3. Upload de tous les installeurs dans la release

## Configuration

La configuration principale se trouve dans `tauri.conf.json` :
- `productName`: Nom de l'application
- `version`: Version de l'application
- `identifier`: Identifiant unique (com.strasflow.app)
- `frontendDist`: Chemin vers le build du frontend

## Dépannage

### Erreur "frontend dist directory not found"
Assurez-vous que le frontend est construit et copié dans `dist/` :
```bash
cd web && npm run build && cd .. && cp -r web/build/client/* dist/
```

### Erreur de dépendances Rust
Mettez à jour Rust :
```bash
rustup update stable
```

### Erreur WebKit (Linux)
Installez les dépendances système requises (voir section Prérequis).

## Plus d'informations

- [Documentation Tauri](https://tauri.app/)
- [Guide de développement Tauri](https://tauri.app/v2/guides/)
