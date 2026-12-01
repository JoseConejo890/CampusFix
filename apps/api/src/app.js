import express from 'express';
import { attachAuthUser } from './auth/authenticate.js';
import { defaultAuthRepository } from './repositories/authRepository.js';
import { defaultCatalogRepository } from './repositories/catalogRepository.js';
import { defaultIncidentsRepository } from './repositories/incidentsRepository.js';
import { defaultSummaryRepository } from './repositories/summaryRepository.js';
import { createAuthRouter } from './routes/auth.js';
import { createCatalogRouter } from './routes/catalog.js';
import { createIncidentsRouter } from './routes/incidents.js';
import { createSummaryRouter } from './routes/summary.js';
import { defaultIncidentUpdatesRepository } from './repositories/incidentUpdatesRepository.js';

/**
 * Creates the Express application with configurable repositories for testing.
 */
export function createApp({
  incidentsRepository = { ...defaultIncidentsRepository, ...defaultIncidentUpdatesRepository },
  catalogRepository = defaultCatalogRepository,
  summaryRepository = defaultSummaryRepository,
  authRepository = defaultAuthRepository,
  resolveActorId,
} = {}) {
  const app = express();

  app.use((req, res, next) => {
    const allowedOrigin = process.env.CORS_ORIGIN || '*';
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
    const devAuth = process.env.NODE_ENV === 'development' && process.env.DEV_AUTH_ENABLED === 'true';
    res.setHeader('Access-Control-Allow-Headers', `Content-Type,Authorization${devAuth ? ',X-User-Id' : ''}`);
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });

  app.use(express.json());
  app.use(attachAuthUser);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authRepository));
  app.use('/api', createCatalogRouter(catalogRepository, authRepository));
  app.use('/api/summary', createSummaryRouter(summaryRepository));
  app.use('/api/incidents', createIncidentsRouter(incidentsRepository, { resolveActorId }));

  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

const app = createApp();

export default app;
