For deploy on Vercel First Change Files Required

Beckend: 

### `pnpm-workspace.yaml`
- **Changed:** Replaced `'set this to true or false'` with `true` for `@prisma/engines`, `argon2`, and `prisma`.
- **Why:** Those invalid placeholder strings prevent `pnpm` from building `argon2` (password hashing) and Prisma engines on Vercel.

### `package.json`
- **Changed and add in scripts:** Replaced `'nest build'` with `prisma generate && nest build`, \
Add `"postinstall": "prisma generate"` .\
Add in dependencies `"prisma": "^7.10.1",` and removed from devdependencies
- **Why:** `src/generated/prisma` is in `.gitignore`, so Vercel wouldn't have it at build time and the build would fail with Cannot find module `'../generated/prisma/client.js'`. Moving prisma ensures it is available even in production installs.


### `refresh-cookie.service.ts`
- **Changed:** Hardcoded path: `'/auth'` to `config.get<string>('COOKIE_PATH')?.trim() || '/auth'`\
- **Why:** Works with our `Next.js` `/api/*` same-origin proxy `(set COOKIE_PATH=/api/auth on Vercel, keep /auth locally)` while keeping SameSite=Strict, HttpOnly, and Secure security.


### `refresh-cookie.service.ts`
- **Changed:** Hardcoded path: `'/auth'` to `config.get<string>('COOKIE_PATH')?.trim() || '/auth'`\
- **Why:** Works with our `Next.js` `/api/*` same-origin proxy `(set COOKIE_PATH=/api/auth on Vercel, keep /auth locally)` while keeping SameSite=Strict, HttpOnly, and Secure security.

### `env.validation.ts`
- **Add:** Added new COOKIE_PATH so also for validation add new lines

### `prisma.service.ts`
- **Added:** Add: `max:5` in `PrismaPg`\
- **Why:** Prevents serverless instances from opening too many database connections against Neon.

### `health.controller.ts`
- **Added:** Add: `health.controller.ts` and add in `app.module.ts` in controller\
- **Why:** Prevents cannot get request in root and /health to check its working properly

### `.gitignore`
- **Added:** Add `/uploads` \
- **Why:** Prevents local test avatar images from being committed to GitHub.

### `next.config.ts`
- **Added:** Add `/uploads` \
- **Why:** Prevents local test avatar images from being committed to GitHub.



## For Frontend




