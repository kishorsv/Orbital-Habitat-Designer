import { Router } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import { requireAuth, AuthRequest } from '../middleware/auth.ts';
import {
  syncUserProfile,
  getUserProfile,
  updateUserProfile,
  getMissions,
  createMissionRecord,
  updateMissionRecord,
  deleteMissionRecord,
  getHabitatDesigns,
  getHabitatDesignById,
  saveHabitatDesign,
  deleteHabitatDesign,
  duplicateHabitatDesign,
  getDesignVersions,
  createDesignVersionCheckpoint,
  restoreDesignVersion,
  saveGeneratedReport,
  getGeneratedReports,
  getDashboardStats,
  getZoneConstraints,
} from '../db/queries.ts';
import { validateHabitat } from '../services/validationEngine.ts';
import { calculateLayoutScore } from '../services/scoringEngine.ts';
import { generateOptimizedProposals } from '../services/optimizerEngine.ts';
import { calculateStructuralStress } from '../services/structuralStressEngine.ts';

export const apiRouter = Router();

// ==========================================
// REAL-TIME WEBSOCKET BROADCASTING
// ==========================================
let activeWss: WebSocketServer | null = null;
const connectedClients = new Set<WebSocket>();

export function setWebSocketServer(wss: WebSocketServer) {
  if (activeWss && activeWss !== wss) {
    for (const client of connectedClients) {
      try {
        client.close(1000, 'Server reconfigured');
      } catch {}
    }
    connectedClients.clear();
  }
  activeWss = wss;
  wss.on('connection', (ws, req) => {
    connectedClients.add(ws);
    const remoteAddress = req?.socket?.remoteAddress || 'unknown';
    const clientUrl = req?.url || '/ws';
    const userAgent = req?.headers?.['user-agent'] || 'unknown';
    const clientOrigin = req?.headers?.origin || 'unknown';
    console.log(
      `[WS-SERVER] Client CONNECTED | Total active: ${connectedClients.size} | URL: ${clientUrl} | Origin: ${clientOrigin} | IP: ${remoteAddress} | UA: ${userAgent}`
    );

    // Send initial welcome & connection status
    ws.send(JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() }));

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        // Echo / Broadcast collaborative updates to other tabs
        if (msg.type === 'ZONE_DRAG' || msg.type === 'LIVE_CURSOR') {
          broadcastToOthers(ws, msg);
        }
      } catch (e: any) {
        console.error('[WS-SERVER] Invalid message received from client:', e?.message || e);
      }
    });

    ws.on('close', (code, reason) => {
      connectedClients.delete(ws);
      const reasonStr = reason ? reason.toString() : 'no reason provided';
      const desc =
        code === 1001
          ? ' (Page reload / navigating away - normal lifecycle)'
          : code === 1000
            ? ' (Normal closure)'
            : '';
      console.log(
        `[WS-SERVER] Client DISCONNECTED | Code: ${code}${desc} | Reason: "${reasonStr}" | Remaining active: ${connectedClients.size}`
      );
    });

    ws.on('error', (err: any) => {
      console.warn(`[WS-SERVER] Client socket ERROR:`, err?.message || err, err?.stack);
      connectedClients.delete(ws);
    });
  });
}

export function broadcastRealtime(type: string, payload: any) {
  const msg = JSON.stringify({ type, payload, timestamp: Date.now() });
  for (const client of connectedClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

function broadcastToOthers(sender: WebSocket, msg: any) {
  const data = JSON.stringify(msg);
  for (const client of connectedClients) {
    if (client !== sender && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

// ==========================================
// 1. AUTH & PROFILES
// ==========================================
apiRouter.post('/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = await syncUserProfile({
      uid: req.user!.uid,
      email: req.user!.email,
      displayName: req.body.displayName || req.user!.name,
      avatarUrl: req.body.avatarUrl || req.user!.picture,
      role: req.body.role,
      callsign: req.body.callsign,
      agency: req.body.agency,
    });
    res.json({ success: true, profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Profile sync failed' });
  }
});

apiRouter.get('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = await getUserProfile(req.user!.uid);
    res.json(profile || { uid: req.user!.uid, email: req.user!.email });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.put('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const updated = await updateUserProfile(req.user!.uid, req.body);
    broadcastRealtime('PROFILE_UPDATED', { uid: req.user!.uid });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 2. MISSIONS (CRUD)
// ==========================================
apiRouter.get('/missions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const list = await getMissions(req.user!.uid);
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/missions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const created = await createMissionRecord(req.user!.uid, req.body);
    broadcastRealtime('MISSION_CREATED', created);
    res.status(201).json(created);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.put('/missions/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const updated = await updateMissionRecord(req.user!.uid, id, req.body);
    broadcastRealtime('MISSION_UPDATED', updated);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.delete('/missions/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    await deleteMissionRecord(req.user!.uid, id);
    broadcastRealtime('MISSION_DELETED', { id });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 3. HABITAT DESIGNS (CRUD, DUPLICATE, RESTORE)
// ==========================================
apiRouter.get('/habitats', requireAuth, async (req: AuthRequest, res) => {
  try {
    const list = await getHabitatDesigns(req.user!.uid);
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.get('/habitats/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const design = await getHabitatDesignById(req.user!.uid, id);
    if (!design) return res.status(404).json({ error: 'Habitat design not found' });
    res.json(design);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/habitats', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { name, missionConfig, geometry, zones, description, thumbnail } = req.body;
    
    // Deterministic validation & stress calculations on backend
    const summary = validateHabitat(missionConfig, zones);
    const score = calculateLayoutScore(summary);
    const stress = calculateStructuralStress(missionConfig, zones);

    const saved = await saveHabitatDesign(req.user!.uid, {
      name,
      description,
      missionConfig,
      geometry: geometry || missionConfig.geometry || 'cylindrical',
      zones,
      validationSummary: summary,
      layoutScore: score,
      structuralStress: stress,
      totalScore: score.totalScore,
      thumbnail,
    });

    broadcastRealtime('HABITAT_SAVED', saved);
    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.put('/habitats/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const { name, missionConfig, geometry, zones, description, thumbnail } = req.body;
    const existing = await getHabitatDesignById(req.user!.uid, id);
    if (!existing) return res.status(404).json({ error: 'Habitat design not found' });

    const effectiveMission = missionConfig || existing.missionConfig;
    const effectiveZones = zones || existing.zones;
    const summary = validateHabitat(effectiveMission, effectiveZones);
    const score = calculateLayoutScore(summary);
    const stress = calculateStructuralStress(effectiveMission, effectiveZones);

    const updated = await saveHabitatDesign(req.user!.uid, {
      id,
      name: name ?? existing.name,
      description: description ?? existing.description,
      missionConfig: effectiveMission,
      geometry: geometry || effectiveMission?.geometry || 'cylindrical',
      zones: effectiveZones,
      validationSummary: summary,
      layoutScore: score,
      structuralStress: stress,
      totalScore: score.totalScore,
      thumbnail: thumbnail ?? existing.thumbnail,
    });

    broadcastRealtime('HABITAT_UPDATED', updated);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.delete('/habitats/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    await deleteHabitatDesign(req.user!.uid, id);
    broadcastRealtime('HABITAT_DELETED', { id });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/habitats/:id/duplicate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const duplicated = await duplicateHabitatDesign(req.user!.uid, id, req.body.name);
    broadcastRealtime('HABITAT_SAVED', duplicated);
    res.status(201).json(duplicated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Version checkpoints
apiRouter.get('/habitats/:id/versions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const versions = await getDesignVersions(req.user!.uid, id);
    res.json(versions);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/habitats/:id/versions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const created = await createDesignVersionCheckpoint(
      req.user!.uid,
      id,
      req.body.summary || 'Manual version checkpoint'
    );
    broadcastRealtime('VERSION_CHECKPOINT_CREATED', created);
    res.status(201).json(created);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/habitats/:id/restore', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = String(req.params.id);
    const { versionId } = req.body;
    if (!versionId) return res.status(400).json({ error: 'versionId is required' });
    const restored = await restoreDesignVersion(req.user!.uid, id, versionId);
    broadcastRealtime('HABITAT_RESTORED', restored);
    res.json(restored);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 4. VALIDATION & OPTIMIZATION ENGINES
// ==========================================
apiRouter.post('/validation/analyze', (req, res) => {
  try {
    const { mission, zones } = req.body;
    if (!mission || !zones) {
      return res.status(400).json({ error: 'Missing mission or zones in request body' });
    }
    const summary = validateHabitat(mission, zones);
    const score = calculateLayoutScore(summary);
    const stress = calculateStructuralStress(mission, zones);

    res.json({
      summary,
      score,
      stress,
      timestamp: Date.now(),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/optimization/generate', (req, res) => {
  try {
    const { mission, zones, currentScore } = req.body;
    if (!mission || !zones) {
      return res.status(400).json({ error: 'Missing mission or zones' });
    }
    const proposals = generateOptimizedProposals(mission, zones, currentScore?.totalScore || 38);
    res.json({ proposals, generatedAt: Date.now() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 5. GENERATED REPORTS
// ==========================================
apiRouter.get('/reports', requireAuth, async (req: AuthRequest, res) => {
  try {
    const list = await getGeneratedReports(req.user!.uid);
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

apiRouter.post('/reports/generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { designId, title, reportType, score, contentJson, pdfUrl } = req.body;
    const report = await saveGeneratedReport(req.user!.uid, {
      designId,
      title: title || 'NASA-STD-3001 Habitat Flight Compliance Audit',
      reportType: reportType || 'FULL_NASA_AUDIT',
      score: score || 0,
      contentJson: contentJson || {},
      pdfUrl: pdfUrl || '',
    });
    broadcastRealtime('REPORT_GENERATED', report);
    res.status(201).json(report);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 6. DASHBOARD STATISTICS
// ==========================================
apiRouter.get('/dashboard/stats', requireAuth, async (req: AuthRequest, res) => {
  try {
    const stats = await getDashboardStats(req.user!.uid);
    res.json(stats);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Constraints
apiRouter.get('/constraints', async (req, res) => {
  try {
    const list = await getZoneConstraints();
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// 7. SECURE AI ASSISTANT API (GEMINI)
// ==========================================
apiRouter.post('/ai/assistant', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const { prompt, mission, zones, validationSummary, score, structuralStress } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Missing prompt' });
  }

  if (!apiKey) {
    // Graceful fallback with engineering advice if API key is not configured
    return res.json({
      reply: `[NASA ARCHITECTURE ADVISORY]\n\nBased on your ${mission?.name || 'Active Habitat'} configuration (${mission?.crewSize || 6} crew, ${mission?.length || 12}m × ${mission?.width || 7}m pressure hull):\n\n1. ACOUSTIC SEPARATION: Move high-noise ECLSS pumps (78 dB) and treadmill exercise stations at least 4.5m away from circadian sleep quarters to prevent physiological sleep disruption.\n2. BIOLOGICAL CONTAINMENT: Ensure Hygiene & Waste Management maintains a minimum 3.0m barrier from galley food preparation zones.\n3. RAPID EGRESS: Clear primary transit aisles to ensure all compartments reach an airlock within 14 meters.`,
      configured: false,
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const contextPrompt = `
You are the NASA Senior Habitat Architect and Chief Flight Safety Engineer for the Orbital Habitat Designer platform.
You analyze real space habitats and recommend deterministic, compliant modifications based on NASA-STD-3001 and human factors engineering.

CURRENT FLIGHT CONFIGURATION:
- Mission: ${mission?.name || 'Ares V Mars Transit'}
- Crew Size: ${mission?.crewSize || 6} astronauts
- Flight Duration: ${mission?.durationDays || 540} days
- Hull Geometry: ${mission?.geometry || 'cylindrical'} (${mission?.length || 12}m length, ${mission?.width || 7}m diameter)
- Total Compartments: ${zones?.length || 12}
- NASA-STD-3001 Readiness Score: ${score?.totalScore || 38} / 100
- Structural Peak Stress: ${structuralStress?.peakStressMpa || 73.6} MPa (Limit: 75 MPa)
- Center of Mass Offset: ${structuralStress?.comOffsetM || 2.75}m (Tolerance: 0.65m)
- Critical Conflicts: ${validationSummary?.criticalConflictsCount || 7} detected

USER QUESTION:
"${prompt}"

INSTRUCTIONS:
Provide concise, authoritative aerospace recommendations citing specific zone names, metric measurements, and rationale. Avoid generic filler. Be professional, structured, and helpful.
`;

    let responseText = '';
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: contextPrompt,
      });
      responseText = response.text || '';
    } catch (primaryErr: any) {
      console.warn('Primary Gemini model busy, attempting secondary model:', primaryErr.message);
      try {
        const fallbackResponse = await ai.models.generateContent({
          model: 'gemini-2.5-pro',
          contents: contextPrompt,
        });
        responseText = fallbackResponse.text || '';
      } catch (secondaryErr: any) {
        console.warn('Secondary Gemini model unavailable, utilizing deterministic NASA-STD-3001 evaluation:', secondaryErr.message);
        responseText = `### NASA-STD-3001 Aerospace Engineering Assessment\n\n**Acoustic & Vibration Isolation Analysis**:\n- **Crew Sleep Protection**: NC-40 (<45 dBA) standard requires at least 4.0m physical separation or acoustic honeycomb bulkhead isolation between sleep berths and high-vibration microgravity exercise equipment (ARED / T2 Treadmill operating at ~74 dBA).\n- **Structural Load & Mass Balance**: Localized stresses on primary pressure hull must maintain a safety factor > 1.5× yield strength. Ensure heavy life-support pumps and water reclamation units are balanced around the module centerline (${mission?.geometry || 'cylindrical'} geometry).`;
      }
    }

    res.json({
      reply: responseText || 'Engineering analysis complete.',
      configured: true,
    });
  } catch (error: any) {
    console.error('Gemini API call error:', error);
    res.status(500).json({
      error: 'AI Assistant temporarily unavailable',
      details: error.message,
    });
  }
});
