# rh-beta — version bêta 2027+

Copie isolée de l'outil RH (la production `../index.html` n'est jamais modifiée).

- Données : Firebase `abracadaparc/beta27/` (chemin séparé) et clés navigateur préfixées `b27_`.
- Nouveautés : onglet « Planning 2027+ » (années 2027-2029, 1 couleur = 1 personne, matin/soir, poste du jour, mascotte avec rotation équitable, alertes durée du travail), historique des contrats et avenants, contrat terminé = disparaît de la connexion salarié.
- Les anciens onglets 2026 restent présents mais ne sont pas encore migrés.

## Modifications du 29/12/2026

`index.html` est modifié directement. L'ancien script `build_beta.py` est supprimé (30/12/2026).

- Onglet « Page équipe » : envoi automatique du planning (prénom, jour, heures, poste) vers la page « Journée de l'équipe » du site.
- Mot de passe et code PIN par défaut supprimés du code : l'espace gestion demande la connexion par e-mail de la gérante.
- Le compte de la tablette n'ouvre que le pointage.
- Jours fériés et ponts comptés comme jours ouverts, 1er mai reconnu chaque année, fin des vacances de printemps corrigée.
- Total d'un anniversaire sans montant saisi : le calcul ne plante plus.

## Protection des données du 30/12/2026

- Fiches, planning de départ et numéros de téléphone retirés du code.
- Le compte tablette lit seulement `abr27_equipe_tablette_v1` (prénom, couleur, dates), mis à jour quand la gérante ouvre l'espace gestion.

## Calculs du 01/01/2027

- Un seul calcul des congés : au prorata du contrat, décompte en jours ouvrables jusqu'à la reprise.
- Modulation : congés payés et maladie neutralisés, heures au-delà de 42 h par semaine à part, solde avec majorations.
- Contrats à heures fixes : heures complémentaires et supplémentaires, semaine par semaine.
- Les heures suivent le contrat signé (« Contrats et avenants »), pas la fiche.
- Dossier Excel et fichier CSV : mêmes heures, pointages compris.
- À confirmer par le cabinet comptable : liste dans l'onglet Notes / Alertes.
