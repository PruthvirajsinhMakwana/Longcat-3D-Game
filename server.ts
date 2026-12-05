import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getLeaderboardEntries,
  getPlayerByUid,
  upsertPlayerProgress,
} from './src/db/players.ts';
import { sanitizeIndianState, STARTER_INDIA_PLAYERS } from './src/game/indiaStates.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'longcat-3d' });
  });

  // Public India & State-wise Leaderboard endpoint (gracefully falls back to starter entries if DB is cold/offline)
  app.get('/api/leaderboard', async (req, res) => {
    const stateParam = typeof req.query.state === 'string' ? req.query.state : 'ALL';
    const limitParam = Number(req.query.limit ?? 50);
    const safeLimit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 5), 100) : 50;
    try {
      const entries = await getLeaderboardEntries(stateParam, safeLimit);
      res.json({ entries, state: stateParam });
    } catch (error: unknown) {
      console.error('GET /api/leaderboard error (serving starter fallback):', error);
      const filtered =
        stateParam && stateParam !== 'ALL'
          ? STARTER_INDIA_PLAYERS.filter(
              (p) => p.state.toLowerCase() === sanitizeIndianState(stateParam).toLowerCase(),
            )
          : STARTER_INDIA_PLAYERS;
      res.json({ entries: filtered.slice(0, safeLimit), state: stateParam, fallback: true });
    }
  });

  // Fetch signed-in user's profile & cloud save payload
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user?.uid) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      const row = await getPlayerByUid(req.user.uid);
      if (!row) {
        return res.json({ exists: false, player: null, savePayload: null });
      }
      res.json({
        exists: true,
        player: {
          uid: row.uid,
          displayName: row.displayName,
          country: row.country,
          state: row.state,
          skin: row.skin,
          catFace: row.catFace,
          highestLevel: row.highestLevel,
          totalSolved: row.totalSolved,
          totalStars: row.totalStars,
          dailyStreak: row.dailyStreak,
          score: row.score,
          clearedLv50: row.clearedLv50,
          clearedLv100: row.clearedLv100,
        },
        savePayload: row.savePayload ? JSON.parse(row.savePayload) : null,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to load profile.';
      console.error('GET /api/me error:', error);
      res.status(500).json({ error: message });
    }
  });

  // Sync signed-in player's stats, state, cosmetics, and cloud save
  app.post('/api/me/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user?.uid) {
        return res.status(401).json({ error: 'Unauthorized' });
      }
      const body = req.body ?? {};
      const savePayloadStr =
        body.savePayload && typeof body.savePayload === 'object'
          ? JSON.stringify(body.savePayload)
          : null;

      const synced = await upsertPlayerProgress({
        uid: req.user.uid,
        email: req.user.email ?? null,
        displayName:
          typeof body.displayName === 'string' && body.displayName.trim()
            ? body.displayName
            : req.user.name || 'Cat Player',
        state: typeof body.state === 'string' ? body.state : 'Gujarat',
        skin: typeof body.skin === 'string' ? body.skin : 'golden',
        catFace: typeof body.catFace === 'string' ? body.catFace : 'classic',
        highestLevel: Number(body.highestLevel ?? 1),
        totalSolved: Number(body.totalSolved ?? 0),
        totalStars: Number(body.totalStars ?? 0),
        dailyStreak: Number(body.dailyStreak ?? 0),
        clearedLv50: Boolean(body.clearedLv50),
        clearedLv100: Boolean(body.clearedLv100),
        savePayload: savePayloadStr,
      });

      res.json(synced);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to sync progress.';
      console.error('POST /api/me/sync error:', error);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (
            filePath.endsWith('sw.js') ||
            filePath.endsWith('index.html') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Longcat 3D server running on http://localhost:${PORT}`);
  });
}

startServer();
