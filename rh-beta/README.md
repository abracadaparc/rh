# rh-beta — version bêta 2027+

Copie isolée de l'outil RH (la production `../index.html` n'est jamais modifiée).

- Données : Firebase `abracadaparc/beta27/` (chemin séparé) et clés navigateur préfixées `b27_`.
- Génération : `python3 rh-beta/build_beta.py` (reconstruit `index.html` depuis la prod + `src/Planning27.jsx`).
- Nouveautés : onglet « Planning 2027+ » (années 2027-2029, 1 couleur = 1 personne, matin/soir, poste du jour, mascotte avec rotation équitable, alertes durée du travail), historique des contrats et avenants, contrat terminé = disparaît de la connexion salarié.
- Les anciens onglets 2026 restent présents mais ne sont pas encore migrés.
