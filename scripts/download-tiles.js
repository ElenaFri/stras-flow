#!/usr/bin/env node
/**
 * Script pour télécharger les tuiles OpenStreetMap localement
 * Usage: node download-tiles.js
 */

import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration pour la zone de Strasbourg/Robertsau
const CONFIG = {
    // Coordonnées de la Robertsau
    bounds: {
        north: 48.6200,
        south: 48.6000,
        east: 7.8000,
        west: 7.7700
    },
    zoomLevels: [12, 13, 14, 15, 16, 17, 18], // Niveaux de zoom à télécharger
    outputDir: '../web/public/tiles',
    tileServer: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    servers: ['a', 'b', 'c'] // Serveurs OSM
};

// Fonction pour convertir lat/lon en coordonnées de tuile
function deg2num(lat, lon, zoom) {
    const latRad = lat * Math.PI / 180;
    const n = Math.pow(2, zoom);
    const x = Math.floor((lon + 180) / 360 * n);
    const y = Math.floor((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2 * n);
    return { x, y };
}

// Fonction pour télécharger une tuile
function downloadTile(z, x, y, server, outputPath) {
    return new Promise((resolve, reject) => {
        const url = `https://${server}.tile.openstreetmap.org/${z}/${x}/${y}.png`;
        const file = fs.createWriteStream(outputPath);

        https.get(url, (response) => {
            if (response.statusCode === 200) {
                response.pipe(file);
                file.on('finish', () => {
                    file.close();
                    console.log(`✓ Téléchargé: ${z}/${x}/${y}.png`);
                    resolve();
                });
            } else {
                reject(new Error(`Erreur HTTP ${response.statusCode} pour ${url}`));
            }
        }).on('error', reject);
    });
}

// Fonction principale
async function downloadTiles() {
    const outputDir = path.join(__dirname, CONFIG.outputDir);

    // Créer les dossiers nécessaires
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    let totalTiles = 0;
    let downloadedTiles = 0;

    for (const zoom of CONFIG.zoomLevels) {
        console.log(`\n📍 Téléchargement niveau ${zoom}...`);

        // Calculer les limites des tuiles
        const topLeft = deg2num(CONFIG.bounds.north, CONFIG.bounds.west, zoom);
        const bottomRight = deg2num(CONFIG.bounds.south, CONFIG.bounds.east, zoom);

        const zoomDir = path.join(outputDir, zoom.toString());
        if (!fs.existsSync(zoomDir)) {
            fs.mkdirSync(zoomDir, { recursive: true });
        }

        // Télécharger chaque tuile
        for (let x = topLeft.x; x <= bottomRight.x; x++) {
            const xDir = path.join(zoomDir, x.toString());
            if (!fs.existsSync(xDir)) {
                fs.mkdirSync(xDir, { recursive: true });
            }

            for (let y = topLeft.y; y <= bottomRight.y; y++) {
                const tilePath = path.join(xDir, `${y}.png`);

                // Éviter de re-télécharger si le fichier existe
                if (!fs.existsSync(tilePath)) {
                    totalTiles++;
                    try {
                        const server = CONFIG.servers[Math.floor(Math.random() * CONFIG.servers.length)];
                        await downloadTile(zoom, x, y, server, tilePath);
                        downloadedTiles++;

                        // Pause pour éviter de surcharger le serveur
                        await new Promise(resolve => setTimeout(resolve, 100));
                    } catch (error) {
                        console.error(`❌ Erreur pour ${zoom}/${x}/${y}:`, error.message);
                    }
                }
            }
        }
    }

    console.log(`\n🎉 Téléchargement terminé!`);
    console.log(`📊 ${downloadedTiles}/${totalTiles} tuiles téléchargées`);
    console.log(`📁 Sauvegardées dans: ${outputDir}`);
}

// Lancer le téléchargement
downloadTiles().catch(console.error);