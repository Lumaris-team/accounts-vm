# Accounts VM API

Backend d’authentification destiné à une VM Oracle Cloud et une base PostgreSQL. Le frontend n’est pas inclus.

## API

`POST /sign-up`

```json
{"username":"alice","email":"alice@example.com","password":"un-mot-de-passe-de-12"}
```

Réponse `201`: `{"id":"..."}`. L’identifiant est généré par la VM et fait exactement 20 caractères.

`POST /sign-in`

```json
{"identifier":"alice","password":"un-mot-de-passe-de-12"}
```

`identifier` accepte le username ou l’adresse email. Réponse `200`: `{"id":"..."}`.

Les mots de passe sont hachés avec `scrypt` et ne sont jamais chiffrés réversiblement. Username, email et identifiant sont chiffrés individuellement avec AES-256-GCM. Des HMAC (« blind indexes ») permettent de retrouver un compte sans stocker ces valeurs en clair. Les requêtes SQL sont paramétrées.

## Installation locale ou sur la VM

1. Installer Node.js 20+ et PostgreSQL, puis créer une base et un utilisateur dédiés.
2. Copier `.env.example` vers `.env` (ne jamais committer `.env`) et générer la clé:

   ```sh
   openssl rand -base64 32
   ```

   `MASTER_KEY` doit être conservée dans un gestionnaire de secrets ou un fichier root-only (`chmod 600`), jamais dans Git. Une perte de cette clé rend les données chiffrées irrécupérables.
3. Appliquer le schéma:

   ```sh
   psql "$DATABASE_URL" -f sql/schema.sql
   ```

4. Installer et lancer:

   ```sh
   npm ci
   npm start
   ```

Par défaut, l’API écoute seulement sur `127.0.0.1:3000`. Mettre Nginx devant elle pour TLS, puis faire pointer le DNS Cloudflare vers l’IP publique de la VM. Dans Cloudflare, utiliser `SSL/TLS: Full (strict)`, conserver le port 443 ouvert uniquement pour Nginx dans le security list Oracle, et ne jamais exposer le port 5432 à Internet.

## Production

Lancer le processus avec systemd, un utilisateur Unix dédié et `EnvironmentFile` root-only. Configurer `ALLOWED_ORIGIN` avec l’origine exacte du site (pas `*`). Activer les sauvegardes chiffrées PostgreSQL et la rotation planifiée de `MASTER_KEY` (une rotation nécessite une migration de ciphertext).

Le compte PostgreSQL de l’API doit avoir uniquement les droits nécessaires sur `accounts`; l’accès SSH doit utiliser des clés, les mises à jour de sécurité doivent être automatiques, et les logs ne doivent jamais contenir de mots de passe, de clés ou de données d’identité.
