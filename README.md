# Outil RH AbracadaParc — refonte 2026

Outil interne de gestion RH (planning, contrats, absences, congés,
export paie mensuel) pour AbracadaParc, parc éco-nature à Goussainville (95).

> 🚧 **Refonte en cours** — démarrage 7 mai 2026.

## Accès

- **App** : https://abracadaparc.github.io/rh/
- **Authentification** : compte Firebase whitelisté côté règles RTDB.

## Sécurité & RGPD

Ce dépôt est public. Règles, vérifiées le 30/12/2026 :
- Aucune donnée personnelle dans le code : ni prénom, ni nom, ni téléphone, ni salaire, ni note sur une personne.
- Les données sont dans **Firebase**, lisibles seulement après connexion par e-mail avec le compte de la gérante.
- La copie gardée dans le navigateur ne contient pas les données sensibles des salariés.
- Numéro de sécurité sociale, IBAN et titre de séjour ne sont pas acceptés par la version bêta.
- Aucun mot de passe ni code par défaut dans le code.

La clé API Firebase reste visible dans le code — c'est attendu et conforme
à la doc Firebase pour les apps web. Sa sécurité repose sur les règles
RTDB et la restriction par domaine, pas sur le secret de la clé.

## Convention collective applicable

**IDCC 1790** — Espaces de loisirs, d'attractions et culturels.

⚠️ Ne pas confondre avec IDCC 1941. Tous les calculs RH doivent
référencer 1790.

## État au 7 mai 2026

Cette version est le code d'origine **entièrement nettoyé** des données
personnelles. La logique métier est inchangée.

La refonte modulaire suivra sur la branche `refonte-2026` :

1. `module-auth` — OAuth Google Workspace (remplace l'auth Firebase
   email/password actuelle).
2. `module-planning` — équipe + réservations.
3. `module-temps` — pointage, congés, absences, retards.
4. `module-historique` — sauvegardes locales + snapshots Sheets +
   restauration de versions.
5. `module-export-paie` — génération Sheets propre par salarié pour le
   service social.

## Stack technique

- **Front** : HTML/JS vanilla sur GitHub Pages.
- **Back** : Google Apps Script déployé en Web App (à créer).
- **Base** : Google Sheets dans le Drive AbracadaParc (cible) +
  Firebase RTDB (transitoire).
- **Sauvegardes** : localStorage navigateur (toutes les 30s) +
  snapshots Sheets (toutes les 5min) + export Drive horodaté à chaque
  session de modification.

## Contact

contact@abracadaparc.fr
