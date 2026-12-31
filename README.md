# CCC — Connexion Cuba

Service `/api/ccc/v1` prévu pour s'intégrer au portail CUBARESORT. **Contrat et squelette seulement : rien n'est activé ni en ligne.**

## Français

**Ce que c'est.** Un petit service Node (20+, sans dépendance) pour une future mise en relation réservée aux adultes (18+) : profils, consentements, blocages, signalements, matchs et messages.

**État.** Seuls `/healthz`, `/version`, `/api/ccc/v1/capabilities` et `/api/ccc/v1/openapi.json` répondent. Les routes privées renvoient `503 integration_unconfigured`. Aucun profil, aucun message, aucune donnée d'exemple. Aucun paiement ni transfert d'argent.

## English

**What it is.** A small dependency-free Node (20+) service for a future adults-only (18+) connection feature: profiles, consents, blocks, reports, matches and messages.

**Status.** Contract and skeleton only, not live. Only health, version, capabilities and the OpenAPI contract answer; private routes return `503 integration_unconfigured`. No profiles, no messages, no sample data, no payments or money transfers.

## Español

**Qué es.** Un pequeño servicio Node (20+) sin dependencias para una futura función de contacto solo para adultos (18+): perfiles, consentimientos, bloqueos, reportes, coincidencias y mensajes.

**Estado.** Solo contrato y esqueleto, no está en línea. Responden únicamente salud, versión, capacidades y el contrato OpenAPI; las rutas privadas devuelven `503 integration_unconfigured`. Sin perfiles, sin mensajes, sin datos de ejemplo, sin pagos ni envíos de dinero.

## Commands

```sh
npm start            # PORT (default 8080); CCC_SHA is reported by /version
npm run validate     # syntax check + tests
npm run verify:live  # read-only public probe of cubaresort.ca; expected to fail until published
```

For a dedicated CCC target, set `CCC_SERVICE_ORIGIN` to its canonical HTTPS origin (no trailing slash) and `CCC_EXPECTED_SHA` to the full 40-character lowercase Git SHA independently read from main. Run `npm run verify:service` to check only `/healthz` and `/version`. A match confirms the reported runtime value. Because `CCC_SHA` is configurable, also compare the deployed image receipt to main before certifying a release.

No deployment without the owner's approval. `Dockerfile.coolify` builds the service image; secrets are never committed.

## Docs

- [API contract](docs/CCC_API_V1_CONTRACT.md) · [database schema](docs/CCC_DB_SCHEMA.md) · [integration handoff](docs/CCC_INTEGRATION_A_HANDOFF.md)
- [Owner decision](docs/CCC_DECISION_A_20261209.md) · [privacy draft](docs/CCC_PRIVACY_DRAFT.md) · [work log](WORKLOG.md)
