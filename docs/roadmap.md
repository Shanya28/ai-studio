# Feuille de route

## Fait

- Prototype d'interface complet : landing, dashboard, cinq studios (Event & Cérémonies, Brand, Beauty, Money, Carrière), projets, créations, profil, page publique d'invitation avec RSVP.
- Visuels générés en SVG : cinq gabarits d'invitation, sept scènes de moodboard, trois concepts de logo, quatre concepts de nail art. Tous pilotés par la palette du projet.
- 31 actions IA intégrées aux modules, réversibles.
- API : authentification JWT, projets, orchestration par modules en parallèle, sorties structurées validées, assistant à opérations, limites de débit, suivi du coût.
- 19 tests automatisés côté backend.

## En cours

- Relier l'interface à l'API.

## Ensuite

- Extraire le frontend du fichier unique vers un projet Vite ou Next.
- Diffusion en flux des modules pendant la génération.
- Génération d'images pour moodboards et packaging.
- Export PDF et PNG côté serveur.
- Journalisation des appels dans `ai_calls`.
- Évaluations de qualité des générations.

## Idées gardées de côté

- Mode Jour J en plein écran.
- Moodboard éditable vignette par vignette.
- Base de prix locaux réels pour crédibiliser le budget.
- Partage d'un projet à plusieurs, avec attribution de tâches.
