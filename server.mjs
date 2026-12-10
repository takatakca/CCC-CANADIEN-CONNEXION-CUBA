// CCC — Connexion Cuba : service /api/ccc/v1 (voie A, intégration CUBARESORT).
// Squelette sans activation : Node http, ZÉRO dépendance, patron composable
// inspiré de CUBARESORT server/api.mjs (capabilities 200, 503 tant que non
// configuré, 401 accès anonyme refusé, JSON seulement, limite corps 16 Ko,
// en-têtes no-store + nosniff).
// AUCUN endpoint ne retourne de profils ou de messages. Aucune donnée
// d'exemple, aucun faux profil. Aucun secret : le SHA vient de CCC_SHA.
import http from 'node:http';
import { fileURLToPath } from 'node:url';

export const CCC_API_VERSION = 1;
export const MAX_BODY_BYTES = 16384;

const OPENAPI = {
  openapi: '3.0.3',
  info: {
    title: 'CCC — Connexion Cuba API',
    version: '1.0.0',
    description:
      'Contrat /api/ccc/v1 (voie A : intégration dans CUBARESORT via proxy isolé). '
      + 'Squelette sans activation : les ressources profils, consentements, '
      + 'blocages, signalements, matchs, conversations, messages et droits '
      + "exigent un service configuré, une auth TAKATAK tenant CCC et une base "
      + 'PostgreSQL provisionnée. 18+ seulement. Aucun profil ni message servi '
      + 'par ce squelette.',
  },
  servers: [{ url: '/api/ccc/v1', description: 'Proxy isolé CUBARESORT vers le service CCC' }],
  paths: {
    '/capabilities': {
      get: {
        summary: 'Capacités du service',
        security: [],
        responses: { 200: { description: 'Capacités, sans authentification' } },
      },
    },
    '/openapi.json': {
      get: {
        summary: 'Contrat OpenAPI',
        security: [],
        responses: { 200: { description: 'Contrat JSON' } },
      },
    },
    '/profiles': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }],
      get: { summary: 'Lister mes profils (authentifié, tenant CCC)', responses: { 200: { description: 'Profils' }, 401: { description: 'Non authentifié' }, 503: { description: 'Service non configuré' } } },
      post: { summary: 'Créer un profil adulte (18+, consentement versionné)', responses: { 201: { description: 'Profil créé' }, 400: { description: 'Champs invalides' }, 401: { description: 'Non authentifié' }, 503: { description: 'Service non configuré' } } },
    },
    '/profiles/{id}': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }, { $ref: '#/components/parameters/resourceId' }],
      get: { summary: 'Lire un profil (contrôle serveur, blocage respecté)', responses: { 200: { description: 'Profil' }, 404: { description: 'Introuvable ou bloqué' } } },
      patch: { summary: 'Modifier mon profil', responses: { 200: { description: 'Profil mis à jour' } } },
      delete: { summary: 'Supprimer mon profil (droit à la suppression)', responses: { 204: { description: 'Supprimé' } } },
    },
    '/consents': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }],
      get: { summary: 'Lister mes consentements versionnés', responses: { 200: { description: 'Consentements' } } },
      post: { summary: 'Accorder ou révoquer un consentement', responses: { 201: { description: 'Consentement enregistré' } } },
    },
    '/blocks': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }],
      get: { summary: 'Lister mes blocages', responses: { 200: { description: 'Blocages' } } },
      post: { summary: 'Bloquer un profil (bidirectionnel)', responses: { 201: { description: 'Blocage enregistré' } } },
      delete: { summary: 'Débloquer un profil', responses: { 204: { description: 'Débloqué' } } },
    },
    '/reports': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }],
      post: { summary: 'Signaler un profil ou un message (modération)', responses: { 201: { description: 'Signalement enregistré' } } },
    },
    '/matches': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }],
      get: { summary: 'Lister mes matchs mutuels', responses: { 200: { description: 'Matchs' } } },
    },
    '/conversations': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }],
      get: { summary: 'Lister mes conversations (match mutuel requis)', responses: { 200: { description: 'Conversations' } } },
    },
    '/conversations/{id}/messages': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }, { $ref: '#/components/parameters/resourceId' }],
      get: { summary: 'Lire les messages d’une conversation', responses: { 200: { description: 'Messages' } } },
      post: { summary: 'Envoyer un message (match mutuel, non bloqué)', responses: { 201: { description: 'Message envoyé' } } },
    },
    '/entitlements': {
      parameters: [{ $ref: '#/components/parameters/tenantHeader' }],
      get: { summary: 'Lire mes droits (Basic / VIP / Ultra — matrice serveur, aucun tarif activé)', responses: { 200: { description: 'Droits' } } },
    },
  },
  components: {
    securitySchemes: {
      takAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'TAK Auth',
        description: 'Jeton TAKATAK du tenant CCC. En-tête X-CCC-Tenant: ccc obligatoire (appliqué par le proxy).',
      },
    },
    parameters: {
      resourceId: {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
      },
      tenantHeader: {
        name: 'X-CCC-Tenant',
        in: 'header',
        required: true,
        schema: { type: 'string', enum: ['ccc'] },
      },
      idempotencyKey: {
        name: 'Idempotency-Key',
        in: 'header',
        required: false,
        schema: { type: 'string' },
        description: 'Clé d’idempotence des POST (rejouer sans double effet).',
      },
    },
  },
  security: [{ takAuth: [] }],
};

export function createCccApiHandler({ authenticate, service } = {}) {
  return async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(JSON.stringify(data));
    };
    try {
      const url = new URL(req.url, 'https://cubaresort.ca');
      const path = url.pathname;

      if (req.method === 'GET' && path === '/healthz') return send(200, { status: 'ok' });
      if (req.method === 'GET' && path === '/version') {
        return send(200, {
          app: 'ccc-connexion',
          version: '1.0.0',
          sha: process.env.CCC_SHA || 'dev',
        });
      }
      if (req.method === 'GET' && path === '/api/ccc/v1/openapi.json') return send(200, OPENAPI);
      if (req.method === 'GET' && path === '/api/ccc/v1/capabilities') {
        return send(200, {
          version: CCC_API_VERSION,
          profiles: 'requires_server_configuration',
          messaging: 'requires_server_configuration',
          payments: false,
        });
      }
      if (!path.startsWith('/api/ccc/v1/')) return send(404, { error: 'not_found' });

      // Surface protégée : aucun service configuré dans ce squelette.
      if (!service || !authenticate) return send(503, { error: 'integration_unconfigured' });

      const actor = await authenticate(req);
      if (!actor || typeof actor.id !== 'string' || !actor.id.trim()) {
        return send(401, { error: 'unauthorized' });
      }
      if (actor.tenant !== 'ccc' || req.headers['x-ccc-tenant'] !== 'ccc') {
        return send(403, { error: 'tenant_rejected' });
      }

      // Corps JSON seulement, limite 16 Ko (patron CUBARESORT).
      let body = {};
      if (req.method !== 'GET') {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
          return send(415, { error: 'json_required' });
        }
        let size = 0;
        const chunks = [];
        for await (const chunk of req) {
          size += chunk.length;
          if (size > MAX_BODY_BYTES) return send(413, { error: 'too_large' });
          chunks.push(chunk);
        }
        if (size > 0) {
          try {
            body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          } catch {
            return send(400, { error: 'invalid_json' });
          }
        }
      }
      void body;

      // Aucune route ressource implémentée dans ce squelette.
      return send(404, { error: 'not_found' });
    } catch {
      return send(500, { error: 'internal_error' });
    }
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8080);
  const server = http.createServer(createCccApiHandler({}));
  server.listen(port, () => {
    console.log(`ccc-connexion listening on port ${port}`);
  });
}
