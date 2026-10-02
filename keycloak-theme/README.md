# RégieArt — Keycloak login theme

Custom Keycloak **login theme** that reproduces the app's original elegant login/registration
look (split-screen: dark teal brand hero on the left, form panel on the right) for the pages
Keycloak itself renders: sign-in, forgot password, reset password, update password, registration
(if enabled), errors and info screens.

## Why this exists

Desktop web now uses real OIDC (Authorization Code + PKCE via `keycloak-js`) instead of a
password-grant form baked into the React app (see `/memories/repo/api-architecture.md`). That
means the actual login / "forgot password" screens are rendered by **Keycloak itself**, not by
the React app — so they were showing Keycloak's default (plain) theme instead of the branded UI.
This folder is a Keycloak theme, not app code; it must be deployed **into the Keycloak server**,
which lives in a separate backend repo/container, not in this frontend workspace.

## Structure

```
keycloak-theme/regieart/login/
  theme.properties          # parent=base, points at resources/css/styles.css
  template.ftl               # shared split-screen layout macro
  login.ftl                  # sign-in form
  login-reset-password.ftl   # "forgot password" — enter email
  login-update-password.ftl  # set a new password (after clicking the emailed link)
  register.ftl               # Keycloak-native registration (only used if you enable
                              # "User registration" in the realm — the app's own /register
                              # page calls the backend's /auth/register directly instead)
  error.ftl / info.ftl        # error & informational pages (e.g. "check your email")
  resources/css/styles.css   # all colors/spacing, ported 1:1 from RegisterPage.module.scss
```

## Deploy locally (Docker Keycloak on `localhost:8090`)

In the **backend** repo/compose that runs the `keycloak` service, mount this folder as a theme
and point Keycloak at it, e.g. in that project's `docker-compose.yml`:

```yaml
services:
  keycloak:
    volumes:
      - ../fronted-regieArt/keycloak-theme/regieart:/opt/keycloak/themes/regieart
    environment:
      - KC_SPI_THEME_STATIC_MAX_AGE=-1     # dev only: disable theme caching
      - KC_SPI_THEME_CACHE_THEMES=false    # dev only: pick up edits without rebuilding
```

Then restart the Keycloak container and, in the **Keycloak admin console**:

1. Realm settings → **Themes** → set **Login theme** = `regieart` → Save.
2. Realm settings → **Login** tab → enable **Forgot password** (and **User registration** only
   if you actually want Keycloak's own sign-up form; otherwise leave it off and keep using the
   app's `/register` page, which posts to the backend and then redirects into the normal
   Keycloak login).
3. Hard-refresh the browser (theme resources are cached aggressively by default).

## Production

Bake the theme into the Keycloak image instead of a bind mount (`COPY keycloak-theme/regieart
/opt/keycloak/themes/regieart` in the Keycloak `Dockerfile`), then set the same "Login theme" in
the production realm.

## Notes

- All copy is hardcoded in French to exactly match the rest of the app's auth pages
  (`RegisterPage.tsx`); it does not rely on Keycloak's message bundles for headings/buttons.
- Colors are the literal hex values behind the app's dark-theme CSS variables
  (`packages/ui/src/theme/colors.scss`), since Keycloak templates can't reach the app's CSS.
- No JS/React is involved — this only changes what Keycloak serves at
  `/realms/regieart/protocol/openid-connect/auth` and its related account-management screens.
