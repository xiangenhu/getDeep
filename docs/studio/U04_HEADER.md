# Subtext U04 integration

Normal root views use one central header and the existing central footer. Header
identity and image-workspace navigation are declarative. Public pages retain the
native email workflow; their Google button is rendered by the canonical login
component and delegates to the existing server authentication flow.

The local custom elements only bind lifecycle and callbacks to canonical
`https://oauth.skoonline.org/sdk/studio.js`. They contain no header markup,
common CSS, shortcuts or release selection. The existing canonical stylesheet is
unchanged. The native verified userinfo response supplies identity. Subtext has no
administrator role model; no role is inferred from email or browser preferences.

Language uses the existing eight-language React dictionary and local preference;
header, footer, document direction and native UI change without a reload. The
existing dictionary is static, not hash/GCS based; U10 remains a dependency.
Appearance delegates to the existing Dark, Classic and Delight presets and profile
persistence. System mode is not implemented by the native theme mechanism. Theme
changes are disabled while the profile editor contains a draft.

Native profile settings remain reachable under App account settings. Contextual
Help, BugFix, central personal Profile & AI and Studio-wide logout are explicitly
unavailable pending their underlying integrations. Text and speech generation stay
in their existing application configuration; U04 does not add credentials or call
a model. The header receives no token, email-address role assertion or private
profile data.

Existing native logout is delegated unchanged. It uses a best-effort server logout
and browser token storage, so confirmed local-session revocation, independent
application logout and Studio-wide logout require U02/U03 work. Existing profile
API authorization must also be reviewed before authenticated compliance is claimed.
This migration does not certify those underlying services.

Full-screen presentation removes header/footer as before. Shared movies, public
factsheets/teasers and callback documents do not acquire a header. A root view
embedded in another page only permits the central language control.

Validation: production Next build, existing footer/showcase contracts, plus a
Chromium native-app fixture at 1280/768/390/320. Fixture checks use synthetic API
identity, native profile/theme callbacks, eight-language persistence/RTL, canonical
Google rendering, unavailable states and touch geometry. No user data, uploads,
paid generation or real account changes are performed. Public and real
authenticated live checks are separate tracker states.

Baseline checks: production audit reports 14 existing advisories (1 critical, 6 high,
7 moderate), including the pinned Next runtime. No dependency manifest/lock changes
are made as part of U04. Existing shared-presentation animation and locale hydration
also have pre-existing ESLint errors; production build/type-check acceptance is
recorded separately. These need dedicated fixes and are not represented as passing.
