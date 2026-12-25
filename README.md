# Accounts VM API

Backend d’authentification destiné à une VM Oracle Cloud et une base PostgreSQL. Le frontend n’est pas inclus.

## API privée

Chaque appel nécessite `Authorization: Bearer <ACCOUNTS_SERVICE_TOKEN>` entre serveurs. Seul un service autorisé ayant vérifié la demande de création ou la maîtrise de l’adresse peut utiliser cet annuaire. La réponse ne constitue jamais une preuve d’identité. Ne transmettez jamais ce secret au navigateur ou aux applications mobiles. Les requêtes avec en-tête Origin sont refusées.

`POST /sign-up`

```json
{"username":"alice","email":"alice@example.com"}
```

Réponse `201`: `{"username":"alice"}`.

`POST /sign-in`

```json
{"email":"alice@example.com"}
```

La VM recherche l’adresse email et renvoie le username correspondant. Si
l’adresse n’existe pas, elle renvoie tout de même un pseudo plausible aléatoire
pour conserver le format de la réponse. Réponse `200`:
`{"username":"alice"}`.

La base ne contient que les paires username-adresse email, chiffrées individuellement avec AES-256-GCM. Des HMAC (« blind indexes ») permettent de retrouver une paire sans stocker ces valeurs en clair. Les requêtes SQL sont paramétrées.

## Installation locale ou sur la VM

1. Installer Node.js 22.18+ et PostgreSQL, puis créer une base et un utilisateur dédiés.
2. Copier `.env.example` vers `.env` (ne jamais committer `.env`) et générer la clé:

   ```sh
   openssl rand -base64 32
   ```

   `MASTER_KEY` doit être conservée dans un gestionnaire de secrets ou un fichier root-only (`chmod 600`), jamais dans Git. Une perte de cette clé rend les données chiffrées irrécupérables.
   Générer séparément `ACCOUNTS_SERVICE_TOKEN` avec une deuxième exécution de la commande et le configurer aussi dans le coffre du service appelant. Coordonner la bascule avec ce service.
3. Appliquer le schéma:

   ```sh
   psql "$DATABASE_URL" -f sql/schema.sql
   ```

4. Installer et lancer:

   ```sh
   npm ci
   npm start
   ```

Par défaut, l’API écoute seulement sur `127.0.0.1:3000`. Réserver le réseau aux services autorisés et protéger les échanges distants par TLS vérifié. Garder PostgreSQL sur le réseau privé.

## Production

Lancer le processus avec systemd, un utilisateur Unix dédié et `EnvironmentFile` root-only. Activer les sauvegardes chiffrées PostgreSQL et la rotation planifiée de `MASTER_KEY` (une rotation nécessite une migration de ciphertext).

Le compte PostgreSQL de l’API doit avoir uniquement les droits nécessaires sur `accounts`; l’accès SSH doit utiliser des clés, les mises à jour de sécurité doivent être automatiques, et les logs ne doivent jamais contenir de mots de passe, de clés ou de données d’identité.
