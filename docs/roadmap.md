# Feuille de route · Wura

Depuis le 29 décembre 2026, Wura ne fait plus que des marques : les studios Event, Beauty, Carrière et Money ont été retirés.

## Réalisé

- **Extraction et modernisation du frontend** : application extraite en projet Vite + TypeScript vanilla strict, gestion de l'état réactif et cycle de rendu robuste.
- **Liaison complète Frontend & Backend** : authentification JWT avec réinitialisation de mot de passe par email (Resend), création de projet en flux continu (NDJSON) et suivi module par module.
- **Génération photographique (Google Gemini)** : remplacement des anciens tracés par de véritables photographies haute couture générées dans la palette du projet (Gemini 3.1 Flash Image) pour l'ambiance, le packaging, les produits et Instagram.
- **Paiements et monétisation** : intégration du widget officiel KKiaPay (Mobile Money et cartes bancaires) et passerelle manuelle MoMo (MTN, Moov, Wave) avec espace d'administration de validation (`#/admin-paiements`).
- **Suivi et audit IA** : journalisation de chaque appel et calcul exact des coûts dans la table `ai_calls`, avec jeu d'évaluations automatisé (`npm run eval`).
- **Écosystème de tests** : 79 tests automatisés côté backend et 15 tests côté frontend validant arithmétique de domaine, schémas de données et règles métier.
- **Carnet « Mes créations »** : galerie éditoriale avec liserés chromatiques, badges d'avancement et recherche instantanée multicritère.
- **Tableau de bord épuré** : mise en valeur directe de la dernière création en cours (*« Reprendre ma création »*) et champ de création rapide (texte ou dictée vocale), sans autre contenu.

## Chantiers suivants

- **Stockage externe des photographies** : téléversement vers un bucket objet S3 / Cloudflare R2 afin d'éviter le stockage des `data:` URIs Base64 dans les lignes JSON de la base de données.
- **Typographie nette incrustée par Gemini** : exploiter les capacités textuelles de Gemini pour inscrire directement les libellés nets sur le logo et les étiquettes packaging.
