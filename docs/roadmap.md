# Feuille de route · Wura

## Réalisé

- **Extraction et modernisation du frontend** : application extraite en projet Vite + TypeScript vanilla strict, gestion de l'état réactif et cycle de rendu robuste.
- **Liaison complète Frontend & Backend** : authentification JWT avec réinitialisation de mot de passe par email (Resend), création de projet en flux continu (NDJSON) et suivi module par module.
- **Génération photographique (Google Gemini)** : remplacement des anciens tracés par de véritables photographies haute couture générées dans la palette du projet (Gemini 3.1 Flash Image) pour les moodboards, packagings, visuels produits, nail art et looks.
- **Paiements et monétisation** : intégration du widget officiel KKiaPay (Mobile Money et cartes bancaires) et passerelle manuelle MoMo (MTN, Moov, Wave) avec espace d'administration de validation (`#/admin-paiements`).
- **Suivi et audit IA** : journalisation de chaque appel et calcul exact des coûts dans la table `ai_calls`, avec jeu d'évaluations automatisé (`npm run eval`).
- **Écosystème de tests** : 121 tests automatisés côté backend et 14 tests côté frontend validant arithmétique de domaine, schémas de données et règles métier.
- **Carnet « Mes créations »** : galerie éditoriale avec liserés chromatiques, badges d'avancement et recherche instantanée multicritère (titre, studio, ambiance, palette).
- **Tableau de bord épuré** : mise en valeur directe de la dernière création en cours (*« Reprendre ma création »*) et champ de création rapide (texte ou dictée vocale), éliminant les redondances avec l'onglet dédié Studios.
- **Centre d'aide & Documentation** : FAQ interactive catégorisée avec recherche en direct et guides pratiques (devis pro, dot, Link-in-Bio).

## Chantiers suivants

- **Stockage externe des photographies** : téléversement vers un bucket objet S3 / Cloudflare R2 afin d'éviter le stockage des `data:` URIs Base64 dans les lignes JSON de la base de données.
- **Typographie nette incrustée par Gemini** : exploiter les capacités textuelles de Gemini pour inscrire directement les libellés nets sur les cartes d'invitation et étiquettes packaging.
- **Déclencheur de rappels par cron externe** : remplacer le minuteur Node.js en mémoire par un endpoint déclenché par un cron HTTP externe.
- **Mode Jour J en plein écran** : interface grand format pour les événements en cours avec rétroplanning en direct et gestion fluide des imprévus.
