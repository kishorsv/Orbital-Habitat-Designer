import { boolean, integer, jsonb, numeric, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// 1. User Profiles
export const profiles = pgTable('profiles', {
  id: text('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').default('Lead Flight Architect'),
  callsign: text('callsign').default('ORBIT-02'),
  agency: text('agency').default('NASA / Artemis Directorate'),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Missions
export const missions = pgTable('missions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => profiles.uid, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  missionType: text('mission_type').notNull(),
  crewSize: integer('crew_size').notNull().default(6),
  durationDays: integer('duration_days').notNull().default(540),
  geometry: text('geometry').notNull().default('cylindrical'),
  length: numeric('length').notNull().default('12.0'),
  width: numeric('width').notNull().default('7.0'),
  height: numeric('height').notNull().default('3.0'),
  emergencyExitsCount: integer('emergency_exits_count').notNull().default(2),
  targetVolumePerCrew: numeric('target_volume_per_crew').notNull().default('50.0'),
  status: text('status').default('active'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. Habitat Designs
export const habitatDesigns = pgTable('habitat_designs', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => profiles.uid, { onDelete: 'cascade' })
    .notNull(),
  missionId: text('mission_id'),
  name: text('name').notNull(),
  description: text('description').default(''),
  missionConfig: jsonb('mission_config').notNull(),
  geometry: text('geometry').notNull().default('cylindrical'),
  zones: jsonb('zones').notNull(), // Complete array of HabitatZone
  validationSummary: jsonb('validation_summary'),
  layoutScore: jsonb('layout_score'),
  structuralStress: jsonb('structural_stress'),
  totalScore: integer('total_score').default(0),
  version: integer('version').default(1),
  isBaseline: boolean('is_baseline').default(false),
  thumbnail: text('thumbnail'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. Habitat Zones (Normalized table for granular queries)
export const habitatZones = pgTable('habitat_zones', {
  id: text('id').primaryKey(),
  designId: text('design_id')
    .references(() => habitatDesigns.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  category: text('category').notNull(),
  x: numeric('x').notNull(),
  y: numeric('y').notNull(),
  width: numeric('width').notNull(),
  length: numeric('length').notNull(),
  height: numeric('height').notNull(),
  rotation: integer('rotation').default(0),
  noiseEmission: integer('noise_emission').default(40),
  noiseSensitivity: integer('noise_sensitivity').default(3),
  privacyLevel: text('privacy_level').default('public'),
  occupancy: integer('occupancy').default(1),
  color: text('color').default('#287BFF'),
  icon: text('icon').default('room'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. Zone Constraints
export const zoneConstraints = pgTable('zone_constraints', {
  id: text('id').primaryKey(),
  categoryA: text('category_a').notNull(),
  categoryB: text('category_b').notNull(),
  constraintType: text('constraint_type').notNull(), // 'separation' | 'adjacency' | 'acoustic' | 'contamination'
  minDistance: numeric('min_distance').notNull().default('0'),
  severity: text('severity').notNull().default('critical'),
  description: text('description').notNull(),
  recommendation: text('recommendation'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. Validation Results
export const validationResults = pgTable('validation_results', {
  id: text('id').primaryKey(),
  designId: text('design_id')
    .references(() => habitatDesigns.id, { onDelete: 'cascade' })
    .notNull(),
  totalScore: integer('total_score').notNull(),
  criticalConflictsCount: integer('critical_conflicts_count').default(0),
  warningConflictsCount: integer('warning_conflicts_count').default(0),
  unreachableZonesCount: integer('unreachable_zones_count').default(0),
  summaryData: jsonb('summary_data').notNull(),
  scoreBreakdown: jsonb('score_breakdown').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. Optimization Results
export const optimizationResults = pgTable('optimization_results', {
  id: text('id').primaryKey(),
  designId: text('design_id')
    .references(() => habitatDesigns.id, { onDelete: 'cascade' })
    .notNull(),
  proposalName: text('proposal_name').notNull(),
  beforeScore: integer('before_score').notNull(),
  afterScore: integer('after_score').notNull(),
  scoreImprovement: integer('score_improvement').notNull(),
  rationale: text('rationale'),
  optimizedZones: jsonb('optimized_zones').notNull(),
  resolvedConflicts: jsonb('resolved_conflicts'),
  status: text('status').default('generated'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Design Versions
export const designVersions = pgTable('design_versions', {
  id: text('id').primaryKey(),
  designId: text('design_id')
    .references(() => habitatDesigns.id, { onDelete: 'cascade' })
    .notNull(),
  versionNumber: integer('version_number').notNull(),
  changeSummary: text('change_summary').default('Periodic checkpoint'),
  snapshotData: jsonb('snapshot_data').notNull(),
  score: integer('score').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. Comparison Records
export const comparisonRecords = pgTable('comparison_records', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => profiles.uid, { onDelete: 'cascade' })
    .notNull(),
  designAId: text('design_a_id').notNull(),
  designBId: text('design_b_id').notNull(),
  title: text('title').notNull(),
  metricsComparison: jsonb('metrics_comparison').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. Generated Reports
export const generatedReports = pgTable('generated_reports', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => profiles.uid, { onDelete: 'cascade' })
    .notNull(),
  designId: text('design_id').references(() => habitatDesigns.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  reportType: text('report_type').default('FULL_NASA_AUDIT'),
  score: integer('score').default(0),
  contentJson: jsonb('content_json').notNull(),
  pdfUrl: text('pdf_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 11. User Activity Logs
export const userActivityLogs = pgTable('user_activity_logs', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => profiles.uid, { onDelete: 'cascade' })
    .notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  details: jsonb('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Drizzle Relationships
export const profilesRelations = relations(profiles, ({ many }) => ({
  missions: many(missions),
  habitatDesigns: many(habitatDesigns),
  generatedReports: many(generatedReports),
  activityLogs: many(userActivityLogs),
}));

export const habitatDesignsRelations = relations(habitatDesigns, ({ one, many }) => ({
  author: one(profiles, {
    fields: [habitatDesigns.userId],
    references: [profiles.uid],
  }),
  zones: many(habitatZones),
  validationResults: many(validationResults),
  optimizationResults: many(optimizationResults),
  versions: many(designVersions),
}));

export const habitatZonesRelations = relations(habitatZones, ({ one }) => ({
  design: one(habitatDesigns, {
    fields: [habitatZones.designId],
    references: [habitatDesigns.id],
  }),
}));
