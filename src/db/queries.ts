import { desc, eq, and, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  profiles,
  missions,
  habitatDesigns,
  habitatZones,
  zoneConstraints,
  validationResults,
  optimizationResults,
  designVersions,
  comparisonRecords,
  generatedReports,
  userActivityLogs,
} from './schema.ts';
import { HabitatZone, MissionConfig, LayoutScore, ValidationSummary } from '../types.ts';

// ==========================================
// 1. PROFILES & USER AUTHENTICATION SYNC
// ==========================================
export async function syncUserProfile(user: {
  uid: string;
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  role?: string;
  callsign?: string;
  agency?: string;
}) {
  try {
    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, user.uid))
      .limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(profiles)
        .set({
          email: user.email,
          displayName: user.displayName || existing[0].displayName,
          avatarUrl: user.avatarUrl || existing[0].avatarUrl,
          updatedAt: new Date(),
        })
        .where(eq(profiles.uid, user.uid))
        .returning();
      return updated[0];
    } else {
      const inserted = await db
        .insert(profiles)
        .values({
          id: `usr_${user.uid.substring(0, 12)}`,
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || 'Flight Architect',
          role: user.role || 'Lead Flight Architect',
          callsign: user.callsign || 'ORBIT-02',
          agency: user.agency || 'NASA / Artemis Directorate',
          avatarUrl: user.avatarUrl || '',
        })
        .returning();
      return inserted[0];
    }
  } catch (error) {
    console.error('Failed to sync user profile:', error);
    throw new Error('Database operation failed: profile sync', { cause: error });
  }
}

export async function getUserProfile(uid: string) {
  try {
    const res = await db.select().from(profiles).where(eq(profiles.uid, uid)).limit(1);
    return res[0] || null;
  } catch (error) {
    console.error('Failed to get user profile:', error);
    throw new Error('Database query failed: profile lookup', { cause: error });
  }
}

export async function updateUserProfile(uid: string, data: Partial<typeof profiles.$inferInsert>) {
  try {
    const updated = await db
      .update(profiles)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(profiles.uid, uid))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Failed to update profile:', error);
    throw new Error('Database operation failed: profile update', { cause: error });
  }
}

// ==========================================
// 2. MISSIONS
// ==========================================
export async function getMissions(userId: string) {
  try {
    return await db
      .select()
      .from(missions)
      .where(eq(missions.userId, userId))
      .orderBy(desc(missions.createdAt));
  } catch (error) {
    console.error('Failed to fetch missions:', error);
    throw new Error('Database query failed: missions lookup', { cause: error });
  }
}

export async function createMissionRecord(userId: string, data: Partial<typeof missions.$inferInsert>) {
  try {
    const id = data.id || `mis_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const created = await db
      .insert(missions)
      .values({
        id,
        userId,
        name: data.name || 'Ares V: Mars Transit Hab',
        missionType: data.missionType || 'MARS_TRANSIT',
        crewSize: data.crewSize || 6,
        durationDays: data.durationDays || 540,
        geometry: data.geometry || 'cylindrical',
        length: String(data.length || '12.0'),
        width: String(data.width || '7.0'),
        height: String(data.height || '3.0'),
        emergencyExitsCount: data.emergencyExitsCount || 2,
        targetVolumePerCrew: String(data.targetVolumePerCrew || '50.0'),
        status: data.status || 'active',
      })
      .returning();
    return created[0];
  } catch (error) {
    console.error('Failed to create mission:', error);
    throw new Error('Database operation failed: mission creation', { cause: error });
  }
}

export async function updateMissionRecord(userId: string, missionId: string, data: Partial<typeof missions.$inferInsert>) {
  try {
    const updated = await db
      .update(missions)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(missions.id, missionId), eq(missions.userId, userId)))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Failed to update mission:', error);
    throw new Error('Database operation failed: mission update', { cause: error });
  }
}

export async function deleteMissionRecord(userId: string, missionId: string) {
  try {
    await db
      .delete(missions)
      .where(and(eq(missions.id, missionId), eq(missions.userId, userId)));
    return { success: true };
  } catch (error) {
    console.error('Failed to delete mission:', error);
    throw new Error('Database operation failed: mission deletion', { cause: error });
  }
}

// ==========================================
// 3. HABITAT DESIGNS (CRUD + DUPLICATE)
// ==========================================
export async function getHabitatDesigns(userId: string) {
  try {
    return await db
      .select()
      .from(habitatDesigns)
      .where(eq(habitatDesigns.userId, userId))
      .orderBy(desc(habitatDesigns.updatedAt));
  } catch (error) {
    console.error('Failed to fetch habitat designs:', error);
    throw new Error('Database query failed: habitat designs lookup', { cause: error });
  }
}

export async function getHabitatDesignById(userId: string, designId: string) {
  try {
    const res = await db
      .select()
      .from(habitatDesigns)
      .where(and(eq(habitatDesigns.id, designId), eq(habitatDesigns.userId, userId)))
      .limit(1);
    return res[0] || null;
  } catch (error) {
    console.error('Failed to fetch habitat design by id:', error);
    throw new Error('Database query failed: habitat design lookup', { cause: error });
  }
}

export async function saveHabitatDesign(
  userId: string,
  data: {
    id?: string;
    missionId?: string;
    name: string;
    description?: string;
    missionConfig: MissionConfig;
    geometry: string;
    zones: HabitatZone[];
    validationSummary?: ValidationSummary | null;
    layoutScore?: LayoutScore | null;
    structuralStress?: any;
    totalScore?: number;
    version?: number;
    isBaseline?: boolean;
    thumbnail?: string;
  }
) {
  try {
    const id = data.id || `hab_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const existing = await db
      .select()
      .from(habitatDesigns)
      .where(and(eq(habitatDesigns.id, id), eq(habitatDesigns.userId, userId)))
      .limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(habitatDesigns)
        .set({
          name: data.name,
          description: data.description || '',
          missionConfig: data.missionConfig,
          geometry: data.geometry,
          zones: data.zones,
          validationSummary: data.validationSummary || null,
          layoutScore: data.layoutScore || null,
          structuralStress: data.structuralStress || null,
          totalScore: data.totalScore || data.layoutScore?.totalScore || 0,
          version: (existing[0].version || 1) + 1,
          updatedAt: new Date(),
        })
        .where(and(eq(habitatDesigns.id, id), eq(habitatDesigns.userId, userId)))
        .returning();

      // Log activity
      await logUserActivity(userId, 'UPDATE_HABITAT', 'habitat_design', id, {
        name: data.name,
        score: updated[0].totalScore,
        zonesCount: data.zones.length,
      });

      return updated[0];
    } else {
      const created = await db
        .insert(habitatDesigns)
        .values({
          id,
          userId,
          missionId: data.missionId || null,
          name: data.name,
          description: data.description || '',
          missionConfig: data.missionConfig,
          geometry: data.geometry,
          zones: data.zones,
          validationSummary: data.validationSummary || null,
          layoutScore: data.layoutScore || null,
          structuralStress: data.structuralStress || null,
          totalScore: data.totalScore || data.layoutScore?.totalScore || 0,
          version: data.version || 1,
          isBaseline: data.isBaseline || false,
          thumbnail: data.thumbnail || '',
        })
        .returning();

      // Log activity
      await logUserActivity(userId, 'CREATE_HABITAT', 'habitat_design', id, {
        name: data.name,
        score: created[0].totalScore,
        zonesCount: data.zones.length,
      });

      return created[0];
    }
  } catch (error) {
    console.error('Failed to save habitat design:', error);
    throw new Error('Database operation failed: save habitat design', { cause: error });
  }
}

export async function deleteHabitatDesign(userId: string, designId: string) {
  try {
    await db
      .delete(habitatDesigns)
      .where(and(eq(habitatDesigns.id, designId), eq(habitatDesigns.userId, userId)));

    await logUserActivity(userId, 'DELETE_HABITAT', 'habitat_design', designId, {});
    return { success: true };
  } catch (error) {
    console.error('Failed to delete habitat design:', error);
    throw new Error('Database operation failed: delete habitat design', { cause: error });
  }
}

export async function duplicateHabitatDesign(userId: string, sourceDesignId: string, newName?: string) {
  try {
    const source = await getHabitatDesignById(userId, sourceDesignId);
    if (!source) throw new Error('Source habitat design not found');

    const newId = `hab_${Date.now()}_copy_${Math.random().toString(36).substring(2, 6)}`;
    const clonedName = newName || `${source.name} (Copy)`;

    const duplicated = await db
      .insert(habitatDesigns)
      .values({
        id: newId,
        userId,
        missionId: source.missionId,
        name: clonedName,
        description: `Duplicated from ${source.name}`,
        missionConfig: source.missionConfig,
        geometry: source.geometry,
        zones: source.zones,
        validationSummary: source.validationSummary,
        layoutScore: source.layoutScore,
        structuralStress: source.structuralStress,
        totalScore: source.totalScore,
        version: 1,
        isBaseline: false,
        thumbnail: source.thumbnail,
      })
      .returning();

    await logUserActivity(userId, 'DUPLICATE_HABITAT', 'habitat_design', newId, {
      sourceId: sourceDesignId,
      name: clonedName,
    });

    return duplicated[0];
  } catch (error) {
    console.error('Failed to duplicate habitat design:', error);
    throw new Error('Database operation failed: duplicate design', { cause: error });
  }
}

// ==========================================
// 4. DESIGN VERSIONS & CHECKPOINTS
// ==========================================
export async function createDesignVersionCheckpoint(
  userId: string,
  designId: string,
  changeSummary: string = 'Auto checkpoint'
) {
  try {
    const design = await getHabitatDesignById(userId, designId);
    if (!design) throw new Error('Habitat design not found');

    const nextVersion = (design.version || 1);
    const versionId = `ver_${designId}_v${nextVersion}_${Date.now()}`;

    const created = await db
      .insert(designVersions)
      .values({
        id: versionId,
        designId,
        versionNumber: nextVersion,
        changeSummary,
        snapshotData: {
          missionConfig: design.missionConfig,
          zones: design.zones,
          validationSummary: design.validationSummary,
          layoutScore: design.layoutScore,
        },
        score: design.totalScore || 0,
      })
      .returning();

    await logUserActivity(userId, 'CREATE_VERSION', 'design_version', versionId, {
      designId,
      versionNumber: nextVersion,
    });

    return created[0];
  } catch (error) {
    console.error('Failed to create version checkpoint:', error);
    throw new Error('Database operation failed: version checkpoint', { cause: error });
  }
}

export async function getDesignVersions(userId: string, designId: string) {
  try {
    const design = await getHabitatDesignById(userId, designId);
    if (!design) throw new Error('Unauthorized or design not found');

    return await db
      .select()
      .from(designVersions)
      .where(eq(designVersions.designId, designId))
      .orderBy(desc(designVersions.versionNumber));
  } catch (error) {
    console.error('Failed to fetch design versions:', error);
    throw new Error('Database query failed: design versions lookup', { cause: error });
  }
}

export async function restoreDesignVersion(userId: string, designId: string, versionId: string) {
  try {
    const design = await getHabitatDesignById(userId, designId);
    if (!design) throw new Error('Unauthorized or design not found');

    const version = await db
      .select()
      .from(designVersions)
      .where(and(eq(designVersions.id, versionId), eq(designVersions.designId, designId)))
      .limit(1);

    if (version.length === 0) throw new Error('Design version checkpoint not found');

    const snapshot = version[0].snapshotData as any;
    const restored = await db
      .update(habitatDesigns)
      .set({
        missionConfig: snapshot.missionConfig || design.missionConfig,
        zones: snapshot.zones || design.zones,
        validationSummary: snapshot.validationSummary || null,
        layoutScore: snapshot.layoutScore || null,
        totalScore: version[0].score || 0,
        version: (design.version || 1) + 1,
        updatedAt: new Date(),
      })
      .where(eq(habitatDesigns.id, designId))
      .returning();

    await logUserActivity(userId, 'RESTORE_VERSION', 'habitat_design', designId, {
      restoredVersionNumber: version[0].versionNumber,
    });

    return restored[0];
  } catch (error) {
    console.error('Failed to restore design version:', error);
    throw new Error('Database operation failed: restore version', { cause: error });
  }
}

// ==========================================
// 5. GENERATED REPORTS
// ==========================================
export async function saveGeneratedReport(
  userId: string,
  data: {
    designId?: string;
    title: string;
    reportType?: string;
    score: number;
    contentJson: any;
    pdfUrl?: string;
  }
) {
  try {
    const id = `rep_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const created = await db
      .insert(generatedReports)
      .values({
        id,
        userId,
        designId: data.designId || null,
        title: data.title,
        reportType: data.reportType || 'FULL_NASA_AUDIT',
        score: data.score,
        contentJson: data.contentJson,
        pdfUrl: data.pdfUrl || '',
      })
      .returning();

    await logUserActivity(userId, 'GENERATE_REPORT', 'generated_report', id, {
      title: data.title,
      score: data.score,
    });

    return created[0];
  } catch (error) {
    console.error('Failed to save generated report:', error);
    throw new Error('Database operation failed: save report', { cause: error });
  }
}

export async function getGeneratedReports(userId: string) {
  try {
    return await db
      .select()
      .from(generatedReports)
      .where(eq(generatedReports.userId, userId))
      .orderBy(desc(generatedReports.createdAt));
  } catch (error) {
    console.error('Failed to get reports:', error);
    throw new Error('Database query failed: reports lookup', { cause: error });
  }
}

// ==========================================
// 6. DASHBOARD AGGREGATED STATISTICS
// ==========================================
export async function getDashboardStats(userId: string) {
  try {
    const designs = await getHabitatDesigns(userId);
    const userMissions = await getMissions(userId);
    const reports = await getGeneratedReports(userId);
    const recentLogs = await db
      .select()
      .from(userActivityLogs)
      .where(eq(userActivityLogs.userId, userId))
      .orderBy(desc(userActivityLogs.createdAt))
      .limit(6);

    let totalZonesCount = 0;
    let highestScore = 0;
    let avgScore = 0;

    if (designs.length > 0) {
      let sumScore = 0;
      for (const d of designs) {
        const zonesList = (d.zones as any[]) || [];
        totalZonesCount += zonesList.length;
        const score = d.totalScore || 0;
        sumScore += score;
        if (score > highestScore) highestScore = score;
      }
      avgScore = Math.round(sumScore / designs.length);
    }

    return {
      totalSavedDesigns: designs.length,
      activeMissionsCount: userMissions.length,
      totalHabitatZones: totalZonesCount,
      highestScore,
      averageScore: avgScore,
      totalReportsCount: reports.length,
      recentProjects: designs.slice(0, 4),
      recentActivity: recentLogs,
      lastUpdated: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Failed to get dashboard stats:', error);
    throw new Error('Database query failed: dashboard stats', { cause: error });
  }
}

// ==========================================
// 7. USER ACTIVITY LOGGING
// ==========================================
export async function logUserActivity(
  userId: string,
  action: string,
  entityType: string,
  entityId?: string | null,
  details?: any
) {
  try {
    const id = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    await db.insert(userActivityLogs).values({
      id,
      userId,
      action,
      entityType,
      entityId: entityId || null,
      details: details || null,
    });
  } catch (error) {
    console.warn('Logging activity failed (non-blocking):', error);
  }
}

// ==========================================
// 8. ZONE CONSTRAINTS
// ==========================================
export async function getZoneConstraints() {
  try {
    return await db.select().from(zoneConstraints);
  } catch (error) {
    console.error('Failed to get zone constraints:', error);
    throw new Error('Database query failed: zone constraints', { cause: error });
  }
}
