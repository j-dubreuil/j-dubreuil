# Site jeremydubreuil.fr

Page statique dans `public/`, formulaire de contact dans `src/worker.js`, hébergement sur Cloudflare Workers. Aucune étape de compilation.

## Mise en ligne

1. Dans Cloudflare, ajouter le domaine `jeremydubreuil.fr`. Avant de changer les serveurs DNS chez le registrar, vérifier que tous les enregistrements existants ont été repris, surtout les `MX` si le domaine reçoit des emails.
2. Dans Email Service, déclarer `jeremydubreuil.fr` comme domaine d'envoi, puis ajouter et vérifier l'adresse qui recevra les demandes. L'envoi vers une adresse vérifiée est gratuit.
3. Dans Workers, importer ce dépôt : commande de déploiement `npx wrangler deploy`, aucune commande de build.
4. Dans les réglages du Worker, ajouter le secret `DESTINATAIRE` avec l'adresse vérifiée à l'étape 2. Ne pas l'écrire dans le dépôt, qui est public.
5. Tester la page et le formulaire sur l'adresse `workers.dev`.
6. Ajouter `jeremydubreuil.fr` comme domaine personnalisé du Worker. C'est cette étape qui remplace l'ancien site.

## Tests

```
node --test tests/worker.test.mjs
```

## Polices

Barlow et Barlow Semi Condensed, licence SIL OFL (`public/fonts/OFL.txt`), hébergées avec le site.
