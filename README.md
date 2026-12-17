# rideshare-mobile

Aplikacioni Next.js është në `aplikacioni/`. Demo publike: https://rideshare-mobile-sooty.vercel.app

## Instalimi

```
cd aplikacioni
npm ci
```

Krijo `aplikacioni/.env.local` (nuk futet në Git) me këto variabla:
`DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`.

## Nisja

```
npm run dev      # http://localhost:3000
npm run build
npm run start
```

## Testet

```
npm test
```

Nis `tests/pranim.test.mjs` (Node `node:test`): tri rastet e pranimit (pranim i vlefshëm,
vendi i fundit i zënë → 409, shofer tjetër → 403). Pjesa "databaza" përdor `DATABASE_URL`
me të dhëna fiktive `J14-*` që fshihen në fund; pa `DATABASE_URL` anashkalohet.
