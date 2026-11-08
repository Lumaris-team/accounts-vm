# Architecture

```text
Client website
    │ HTTPS (Cloudflare DNS/proxy)
    ▼
Nginx on Oracle Cloud VM
    │ localhost:3000
    ▼
Node.js API
    ├── /sign-up, /sign-in
    ├── AES-256-GCM field encryption
    ├── HMAC blind indexes
    └── scrypt password verification
    │ TLS PostgreSQL connection
    ▼
Oracle PostgreSQL database
```

`src/index.js` wires the process, `src/server.js` handles HTTP and validation,
`src/auth.js` contains account operations, `src/crypto.js` owns key derivation
and cryptography, and `src/db.js` creates the PostgreSQL pool. The SQL schema
is versioned in `sql/schema.sql`.

The VM process never serves frontend assets. TLS termination, rate limiting and
request size limits at the edge should be configured in Nginx/Cloudflare as
well as the application-level validation.
