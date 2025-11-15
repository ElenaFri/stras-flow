@echo off
setlocal enabledelayedexpansion

echo === Fusion OSM 100% propre avec merge-duplicates ===
echo.

REM Chemin vers Osmosis (à modifier si besoin)
set OSMOSIS=C:\osmosis\bin\osmosis.bat

REM Vérifier Osmosis
if not exist "%OSMOSIS%" (
    echo ERREUR : Osmosis n'est pas installe ou le chemin est incorrect.
    echo Modifie la variable OSMOSIS dans ce fichier .bat
    pause
    exit /b
)

echo Detection des fichiers .osm...

REM Construire la commande Osmosis dynamiquement
set CMD=%OSMOSIS%

set COUNT=0
for %%F in (*.osm) do (
    echo   - Ajout du fichier : %%F
    set CMD=!CMD! --rx file=%%F
    set /a COUNT+=1
)

echo.

if %COUNT% LSS 2 (
    echo Il faut au moins 2 fichiers .osm pour une fusion.
    pause
    exit /b
)

echo Fichiers detectes : %COUNT%
echo.

REM Ajouter les merges (COUNT - 1 merges) avec merge-duplicates
set /a MERGES=%COUNT%-1
for /l %%M in (1,1,%MERGES%) do (
    set CMD=!CMD! --merge
)

REM Output final
set CMD=!CMD! --wx merged.osm

echo === Execution de la fusion ===
echo.

REM Exécuter Osmosis
%CMD%

echo.
echo === Fusion terminée ===
echo Résultat : merged.osm
echo.
pause
