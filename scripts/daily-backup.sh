#!/bin/bash

# Backup quotidien des branches feature vers depot securise

set -e

BACKUP_REMOTE="https://git.unistra.fr/fenrir/nidhoggr_backup.git"
DATE=$(date +%Y-%m-%d)

echo "=== Backup du $DATE ==="

# Verifier la variable de token
if [ -n "$BACKUP_TOKEN" ]; then
    TOKEN="$BACKUP_TOKEN"
elif [ -n "$BACKUP_TOKEN_TEST" ]; then
    TOKEN="$BACKUP_TOKEN_TEST"
else
    echo "ERREUR: Variable BACKUP_TOKEN manquante"
    exit 1
fi

echo "Token detecte: ${#TOKEN} caracteres"

# Configuration Git
git config --global user.name "GitLab Backup Bot"
git config --global user.email "backup@local"

# Ajouter remote backup
BACKUP_AUTH="https://gitlab-ci-token:${TOKEN}@git.unistra.fr/fenrir/nidhoggr_backup.git"
git remote add backup "$BACKUP_AUTH" 2>/dev/null || git remote set-url backup "$BACKUP_AUTH"

echo "Remote backup configure"
git fetch --all

# Backup des branches feature
echo "=== Debut des backups ==="

git branch -r | grep "origin/feature/" | while read branch; do
    branch_name=$(echo "$branch" | sed 's/origin\///')
    backup_name="backup-$DATE-$branch_name"
    
    echo "Backup: $branch_name -> $backup_name"
    
    if git push backup "$branch:refs/heads/$backup_name" --force; then
        echo "Succes: $backup_name"
    else
        echo "Echec: $branch_name"
    fi
done

echo "=== Backup terminé ==="

# Nettoyage des anciens backups (garder seulement les 5 derniers jours)
echo "=== Nettoyage des anciens backups ==="
git fetch backup

CUTOFF_TIMESTAMP=$(($(date +%s) - 5*24*60*60))
CUTOFF_DATE=$(date -d "@$CUTOFF_TIMESTAMP" +%Y-%m-%d 2>/dev/null || date -r $CUTOFF_TIMESTAMP +%Y-%m-%d)
echo "Suppression des backups anterieurs au: $CUTOFF_DATE"

git branch -r | grep "backup/backup-" | while read remote_branch; do
    branch_name=$(echo "$remote_branch" | sed 's/backup\///')
        if [[ "$branch_name" =~ backup-([0-9]{4}-[0-9]{2}-[0-9]{2})- ]]; then
        backup_date="${BASH_REMATCH[1]}"
        
        if [[ "$backup_date" < "$CUTOFF_DATE" ]]; then
            echo "Suppression ancien backup: $branch_name ($backup_date)"
            
            if git push backup --delete "$branch_name" 2>/dev/null; then
                echo "Supprime: $branch_name"
            else
                echo "Echec suppression: $branch_name"
            fi
        else
            echo "Conservation: $branch_name ($backup_date)"
        fi
    fi
done

echo "=== Nettoyage terminé ==="