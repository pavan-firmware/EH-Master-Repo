'use strict';

/**
 * EH Home — Production Backend Application Factory (Phase 7A)
 *
 * Bootstraps services, repositories, authentication, membership authorization,
 * and API routers into a unified, framework-agnostic Node.js application handler.
 */

const url = require('url');
const crypto = require('crypto');
const { DatabaseClient, createDatabaseClient } = require('./shared/db-client');
const {
  UserRepository,
  HomeRepository,
  RoomRepository,
  ProductRepository,
  CapabilityRepository,
  DeviceRepository,
  DeviceStateRepository,
  CommandRepository,
  EventRepository,
  AuditRepository,
  OutboxRepository,
  ProvisioningSessionRepository,
  RefreshTokenRepository,
  SceneRepository,
  AutomationRepository,
  ScheduleRepository,
  AutomationExecutionLogRepository,
  DeviceActivityLogRepository,
  DeviceHealthRepository,
  NotificationRepository,
  InvitationRepository,
  SyncRepository,
  ExportRepository,
  FirmwareReleaseRepository,
  OtaOperationRepository,
  OtaRolloutRepository,
  DeviceMaintenanceRepository,
  DeviceTelemetryRepository,
  TelemetryAggregateRepository,
  EnergyThresholdRepository,
  EnergyEventRepository,
  EnergyAutomationExecutionRepository,
  EnergyOptimizationRepository,
  EnergyTariffRepository,
  TariffPeriodRepository,
  EnergyBudgetRepository,
  CostOptimizationRepository,
  EnergyForecastRepository,
  EnergyAnomalyRepository,
  EnergyBaselineRepository,
  ForecastAccuracyRepository,
  EnergyEfficiencyScoreRepository,
  PresenceSignalRepository,
  PresenceStateRepository,
  HomeContextRepository,
  ContextOverrideRepository,
  ContextTransitionRepository,
  IntelligenceDecisionRepository,
  IntelligenceRecommendationRepository,
  IntelligenceOutcomeRepository,
  ReliabilityIncidentRepository,
  ReliabilityDiagnosticRepository,
  ReliabilityRecoveryRepository,
  ReliabilityHealthSnapshotRepository,
  MaintenanceRecommendationRepository,
  // Phase 26 — Multi-Protocol Connectivity
  DeviceTransportRepository,
  DeviceConnectionStateRepository,
  CommissioningSessionRepository,
  TransportHealthSnapshotRepository,
  // Phase 27 — Product Discovery & Consumer Device Add
  DeviceAddSessionRepository,
  // Phase 28 — Local-First Home Control & Edge Execution
  LocalRouteCacheRepository,
  EdgeExecutionRepository,
  LocalDiscoveryNodeRepository,
  // Phase 29 — Matter Ecosystem Interoperability
  MatterDeviceRepository,
  MatterFabricRepository,
  ExternalPlatformLinkRepository,
  // Phase 31 — Secure Operations, Audit & Platform Observability
  OperationalEventRepository,
  SecurityAuditRepository,
  SystemHealthRepository,
  // Phase 32 — Secure Device Identity, Trust & Credential Lifecycle
  DeviceTrustRepository,
  // Phase 33 — Disaster Recovery, Backup & State Resilience
  RecoveryRepository,
  // Phase 41 — Production Device Fleet Management & Safe OTA Rollout
  FleetFirmwareRepository,
  // Phase 43 — Observability, Monitoring & Incidents
  PlatformIncidentRepository,
  PlatformAlertRepository
} = require('./repositories');

const { AuthService } = require('./services/auth.service');
const { HomeService } = require('./services/home.service');
const { FloorService } = require('./services/floor.service');
const { RoomService } = require('./services/room.service');
const { DeviceService } = require('./services/device.service');
const { ProvisioningService } = require('./services/provisioning.service');
const { DeviceClaimService } = require('./services/device-claim.service');
const { ProductCatalogService } = require('./services/product-catalog.service');
const { DeviceAddService } = require('./services/device-add.service');
const { DeviceCommandService } = require('./services/device-command.service');
const { DeviceEventTelemetryIngestionService } = require('./services/device-event-telemetry-ingestion.service');
const { OtaService } = require('./services/ota.service');
const { EnergyService } = require('./services/energy.service');
const { SceneService } = require('./services/scene.service');
const { AutomationService } = require('./services/automation.service');
const { ScheduleService } = require('./services/schedule.service');
const { DeviceManagementService } = require('./services/device-management.service');
const { NotificationService } = require('./services/notification.service');
const { InvitationService } = require('./services/invitation.service');
const { SyncService } = require('./services/sync.service');
const { DataExportService } = require('./services/data-export.service');
const { DataRetentionService } = require('./services/data-retention.service');
const { ContextService } = require('./services/context.service');
const { IntelligenceService } = require('./services/intelligence.service');
const { ReliabilityService } = require('./services/reliability.service');
const { ConnectivityService } = require('./services/connectivity.service');
const { ExecutionRoutingService } = require('./services/execution-routing.service');
const { LocalExecutionService } = require('./services/local-execution.service');
const { LocalDiscoveryService } = require('./services/local-discovery.service');
const { EdgeAutomationService } = require('./services/edge-automation.service');
const { MatterCapabilityMappingService } = require('./services/matter-capability-mapping.service');
const { MatterCommissioningService } = require('./services/matter-commissioning.service');
const { MatterStateSyncService } = require('./services/matter-state-sync.service');
const { MatterIntegrationService } = require('./services/matter-integration.service');
const { createPushProvider } = require('./services/push-notification-provider');
const { createBackupProvider } = require('./services/backup-provider');

const { AuthApiRouter } = require('./api/auth.router');
const { AccountApiRouter } = require('./api/account.router');
const { InvitationApiRouter } = require('./api/invitation.router');
const { SyncApiRouter } = require('./api/sync.router');
const { HomeDeviceApiRouter } = require('./api/home-device.router');
const { ProvisioningClaimApiRouter } = require('./api/provisioning-claim.router');
const { ApiRouter: ProductCatalogApiRouter } = require('./api/product-catalog.router');
const { buildRouteHandlers: buildCommandRouteHandlers } = require('./api/device-command.router');
const { OtaApiRouter } = require('./api/ota.router');
const { EnergyApiRouter } = require('./api/energy.router');
const { ContextApiRouter } = require('./api/context.router');
const { IntelligenceApiRouter } = require('./api/intelligence.router');
const { ReliabilityApiRouter } = require('./api/reliability.router');
const { ConnectivityApiRouter } = require('./api/connectivity.router');
const { EdgeControlApiRouter } = require('./api/edge-control.router');
const { MatterApiRouter } = require('./api/matter.router');
const { AutomationSceneApiRouter } = require('./api/automation-scene.router');
const { DeviceManagementApiRouter } = require('./api/device-management.router');
const { NotificationApiRouter } = require('./api/notification.router');
const { OperationsApiRouter } = require('./api/operations.router');
const { DeviceTrustApiRouter } = require('./api/device-trust.router');
const { RecoveryApiRouter } = require('./api/recovery.router');
const { OperationalReadinessRouter } = require('./api/operational-readiness.router');
const { FleetAdminApiRouter } = require('./api/fleet-admin.router');
const { ObservabilityApiRouter } = require('./api/observability.router');
const { HubGatewayService } = require('./services/hub-gateway.service');
const { HubApiRouter } = require('./api/hub.router');
const { RealtimeStreamRouter } = require('./api/realtime-stream.router');
const { DeviceTrustService } = require('./services/device-trust.service');
const { RecoveryService } = require('./services/recovery.service');
const { OperationalReadinessService } = require('./services/operational-readiness.service');
const { OperationsAuditService } = require('./services/operations-audit.service');
const { OperationTraceService } = require('./services/operation-trace.service');
const { SystemHealthService } = require('./services/system-health.service');
const { OperationsMetricsService } = require('./services/operations-metrics.service');
const { FirmwareReleaseService } = require('./services/firmware-release.service');
const { OtaEligibilityService } = require('./services/ota-eligibility.service');
const { OtaRolloutPolicyService } = require('./services/ota-rollout-policy.service');
const { FleetFirmwareService } = require('./services/fleet-firmware.service');
const { OtaRolloutService } = require('./services/ota-rollout.service');
const { MetricsService, defaultMetrics } = require('./services/metrics.service');
const { AlertRulesService } = require('./services/alert-rules.service');
const { IncidentService } = require('./services/incident.service');
const { StructuredLogger, defaultLogger } = require('./shared/structured-logger');
const { AutomationSchedulerWorker } = require('./workers/automation-scheduler-worker');
const { NotificationDeliveryWorker } = require('./workers/notification-delivery-worker');

const { requireAuthentication } = require('./shared/auth-middleware');
const { HomeAuthorizationService } = require('./shared/home-authorization');
const { RateLimiter } = require('./shared/rate-limiter');
const { AuditRedactionService } = require('./services/audit-redaction.service');


/**
 * Endpoint Security Classification Registry
 */
const PUBLIC_ROUTES = [
  'GET /health',
  'GET /health/liveness',
  'GET /health/readiness',
  'GET /health/startup',
  'GET /api/v1/health',
  'GET /api/v1/health/liveness',
  'GET /api/v1/health/readiness',
  'GET /api/v1/health/startup',
  'GET /api/v1/health/diagnostics',
  'POST /api/v1/auth/register',
  'POST /api/v1/auth/login',
  'POST /api/v1/auth/refresh',
  'GET /api/v1/products',
  'GET /api/v1/products/discovery',
  'GET /api/v1/products/search',
  'GET /api/v1/products/categories',
  'GET /api/v1/products/families',
  'POST /api/v1/products/compatibility',
  'GET /api/v1/capabilities',
  'GET /api/v1/ota/check',
  'GET /api/v1/operations/health'
];

function isPublicRoute(method, pathname) {
  const exactKey = `${method} ${pathname}`;
  if (PUBLIC_ROUTES.includes(exactKey)) return true;

  if ((method === 'GET' || method === 'HEAD') && (
    pathname.startsWith('/api/v1/products/') ||
    pathname.startsWith('/api/v1/product-variants/') ||
    pathname.startsWith('/api/v1/capabilities/') ||
    pathname.startsWith('/api/v1/ota/manifests/') ||
    pathname.startsWith('/api/v1/ota/binaries/') ||
    (pathname.startsWith('/api/v1/hubs/') && pathname.endsWith('/stream')) ||
    /^\/api\/v1\/homes\/[^/]+\/stream$/.test(pathname)
  )) {
    return true;
  }
  if (method === 'POST' && (
    pathname === '/api/v1/hubs/register' ||
    (pathname.startsWith('/api/v1/hubs/') && pathname.endsWith('/sync'))
  )) {
    return true;
  }
  return false;
}

/**
 * Helper to parse JSON body from incoming HTTP stream
 */
function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      return resolve(req.body);
    }
    if (typeof req.body === 'string') {
      if (!req.body || req.body.trim() === '') return resolve({});
      try {
        return resolve(JSON.parse(req.body));
      } catch (err) {
        const syntaxErr = new Error('Invalid JSON payload');
        syntaxErr.statusCode = 400;
        return reject(syntaxErr);
      }
    }
    if (typeof req.on !== 'function') {
      return resolve({});
    }
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 1e6) { // 1MB payload limit safeguard
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!data || data.trim() === '') return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (err) {
        const syntaxErr = new Error('Invalid JSON payload');
        syntaxErr.statusCode = 400;
        reject(syntaxErr);
      }
    });
    req.on('error', err => reject(err));
  });
}

/**
 * Helper to send standardized JSON response with production security headers (Phase 42 Hardening)
 */
function sendJsonResponse(res, statusCode, data) {
  if (res.headersSent) return;
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Correlation-ID, X-Request-ID, Accept',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store, no-cache, must-revalidate'
  };
  if (res.correlationId) {
    headers['X-Correlation-ID'] = res.correlationId;
  }
  res.writeHead(statusCode, headers);
  res.end(JSON.stringify(data));
}

/**
 * Create and configure application instance
 */
function createApp(options = {}) {
  const db = options.db || createDatabaseClient(options);

  // 1. Repositories
  const userRepo = new UserRepository(db);
  const homeRepo = new HomeRepository(db);
  const roomRepo = new RoomRepository(db);
  const productRepo = new ProductRepository(db);
  const capRepo = new CapabilityRepository(db);
  const deviceRepo = new DeviceRepository(db);
  const deviceStateRepo = new DeviceStateRepository(db);
  const commandRepo = new CommandRepository(db);
  const eventRepo = new EventRepository(db);
  const auditRepo = new AuditRepository(db);
  const outboxRepo = new OutboxRepository(db);
  const provisioningRepo = new ProvisioningSessionRepository(db);
  const refreshTokenRepo = new RefreshTokenRepository(db);
  const sceneRepo = new SceneRepository(db);
  const automationRepo = new AutomationRepository(db);
  const scheduleRepo = new ScheduleRepository(db);
  const logRepo = new AutomationExecutionLogRepository(db);
  const activityLogRepo = new DeviceActivityLogRepository(db);
  const healthRepo = new DeviceHealthRepository(db);
  const notificationRepo = new NotificationRepository(db);
  const invitationRepo = new InvitationRepository(db);
  const syncRepo = new SyncRepository(db);
  const exportRepo = new ExportRepository(db);
  const firmwareRepo = new FirmwareReleaseRepository(db);
  const operationRepo = new OtaOperationRepository(db);
  const rolloutRepo = new OtaRolloutRepository(db);
  const maintenanceRepo = new DeviceMaintenanceRepository(db);
  const telemetryRepo = options.telemetryRepo || new DeviceTelemetryRepository(db);
  const aggregateRepo = options.aggregateRepo || new TelemetryAggregateRepository(db);
  const thresholdRepo = options.thresholdRepo || new EnergyThresholdRepository(db);
  const energyEventRepo = options.energyEventRepo || new EnergyEventRepository(db);
  const executionRepo = options.executionRepo || new EnergyAutomationExecutionRepository(db);
  const optimizationRepo = options.optimizationRepo || new EnergyOptimizationRepository(db);
  const tariffRepo = options.tariffRepo || new EnergyTariffRepository(db);
  const tariffPeriodRepo = options.tariffPeriodRepo || new TariffPeriodRepository(db);
  const budgetRepo = options.budgetRepo || new EnergyBudgetRepository(db);
  const costOptimizationRepo = options.costOptimizationRepo || new CostOptimizationRepository(db);
  const forecastRepo = options.forecastRepo || new EnergyForecastRepository(db);
  const anomalyRepo = options.anomalyRepo || new EnergyAnomalyRepository(db);
  const baselineRepo = options.baselineRepo || new EnergyBaselineRepository(db);
  const accuracyRepo = options.accuracyRepo || new ForecastAccuracyRepository(db);
  const efficiencyRepo = options.efficiencyRepo || new EnergyEfficiencyScoreRepository(db);
  const signalRepo = options.signalRepo || new PresenceSignalRepository(db);
  const presenceStateRepo = options.presenceStateRepo || new PresenceStateRepository(db);
  const contextRepo = options.contextRepo || new HomeContextRepository(db);
  const overrideRepo = options.overrideRepo || new ContextOverrideRepository(db);
  const transitionRepo = options.transitionRepo || new ContextTransitionRepository(db);
  const decisionRepo = options.decisionRepo || new IntelligenceDecisionRepository(db);
  const recommendationRepo = options.recommendationRepo || new IntelligenceRecommendationRepository(db);
  const outcomeRepo = options.outcomeRepo || new IntelligenceOutcomeRepository(db);
  // Phase 25 — Reliability repos
  const reliabilityIncidentRepo = options.reliabilityIncidentRepo || new ReliabilityIncidentRepository(db);
  const reliabilityDiagnosticRepo = options.reliabilityDiagnosticRepo || new ReliabilityDiagnosticRepository(db);
  const reliabilityRecoveryRepo = options.reliabilityRecoveryRepo || new ReliabilityRecoveryRepository(db);
  const reliabilitySnapshotRepo = options.reliabilitySnapshotRepo || new ReliabilityHealthSnapshotRepository(db);
  const maintenanceRecRepo = options.maintenanceRecRepo || new MaintenanceRecommendationRepository(db);
  // Phase 26 Repositories
  const deviceTransportRepo = options.deviceTransportRepo || new DeviceTransportRepository(db);
  const deviceConnectionStateRepo = options.deviceConnectionStateRepo || new DeviceConnectionStateRepository(db);
  const commissioningSessionRepo = options.commissioningSessionRepo || new CommissioningSessionRepository(db);
  const transportHealthSnapshotRepo = options.transportHealthSnapshotRepo || new TransportHealthSnapshotRepository(db);
  // Phase 27 Repositories
  const deviceAddSessionRepo = options.deviceAddSessionRepo || new DeviceAddSessionRepository(db);
  // Phase 28 Repositories
  const localRouteRepo = options.localRouteRepo || new LocalRouteCacheRepository(db);
  const edgeExecutionRepo = options.edgeExecutionRepo || new EdgeExecutionRepository(db);
  const localDiscoveryNodeRepo = options.localDiscoveryNodeRepo || new LocalDiscoveryNodeRepository(db);
  // Phase 29 Repositories
  const matterDeviceRepo = options.matterDeviceRepo || new MatterDeviceRepository(db);
  const matterFabricRepo = options.matterFabricRepo || new MatterFabricRepository(db);
  const externalPlatformLinkRepo = options.externalPlatformLinkRepo || new ExternalPlatformLinkRepository(db);
  // Phase 31 Repositories
  const operationalEventRepo = options.operationalEventRepo || new OperationalEventRepository(db);
  const securityAuditRepo = options.securityAuditRepo || new SecurityAuditRepository(db);
  const systemHealthRepo = options.systemHealthRepo || new SystemHealthRepository(db);

  // 2. Services
  const authService = options.authService || new AuthService({
    userRepo,
    refreshTokenRepo,
    privateKey: options.privateKey,
    publicKey: options.publicKey
  });
  const homeService = new HomeService({ homeRepo, userRepo, auditRepo });
  const floorService = new FloorService({ roomRepo, homeRepo, auditRepo });
  const roomService = new RoomService({ roomRepo, homeRepo, deviceRepo, auditRepo });
  const deviceService = new DeviceService({ deviceRepo, deviceStateRepo, homeRepo, roomRepo, auditRepo });
  const provisioningService = new ProvisioningService({ provisioningRepo, deviceRepo, auditRepo });
  const deviceClaimService = new DeviceClaimService({ deviceService, deviceRepo, homeRepo, provisioningRepo, auditRepo });
  const catalogService = options.catalogService || new ProductCatalogService();
  deviceRepo.productCatalogService = catalogService;

  // Pre-seed product variants from definitions into db for relational integrity
  try {
    const definitions = catalogService.loadProductDefinitions();
    for (const def of definitions) {
      const v = def.metadata;
      if (v && v.productVariantId) {
        db.findById('product_variants', v.productVariantId).then(existing => {
          if (!existing) {
            db.insert('product_variants', v.productVariantId, {
              product_id: `eh-${def.family}`,
              variant_slug: def.variant,
              display_name: v.displayName,
              channel_count: v.channelCount,
              channels: v.channels,
              hardware_profile: v.hardwareProfile,
              connectivity_profile: v.connectivityProfile,
              capabilities: v.capabilities,
              electrical_specifications: v.electricalSpecifications,
              firmware_family: v.firmwareFamily,
              supported_hardware_revisions: v.supportedHardwareRevisions
            }).catch(() => {});
          }
        }).catch(() => {});
      }
    }
  } catch (_) {}

  const mqttTransport = options.mqttTransport || null;
  const { RealtimeEventBus } = require('./services/realtime-event-bus');
  const eventBus = options.eventBus || new RealtimeEventBus();
  const pushProvider = options.pushProvider || createPushProvider(
    options.pushProviderType || (options.config && options.config.push && options.config.push.providerType) || 'simulated',
    options.pushProviderOptions || (options.config && options.config.push) || {}
  );
  const backupProvider = options.backupProvider || createBackupProvider(
    options.backupProviderType || (options.config && options.config.backup && options.config.backup.providerType) || 'memory',
    options.backupProviderOptions || (options.config && options.config.backup) || {}
  );

  const authMiddleware = requireAuthentication(authService);
  const homeAuthService = new HomeAuthorizationService({ homeRepo, deviceRepo, roomRepo });

  const notificationService = options.notificationService || new NotificationService({
    notificationRepository: notificationRepo,
    homeRepository: homeRepo,
    userRepository: userRepo,
    realtimeEventBus: eventBus,
    pushProvider
  });

  const { RedisStateCacheService } = require('./services/redis-state-cache.service');
  const { TelemetryBatchWorker } = require('./workers/telemetry-batch-worker');

  const redisStateCacheService = options.redisStateCacheService || new RedisStateCacheService();
  deviceService.redisStateCacheService = redisStateCacheService;
  const telemetryBatchWorker = options.telemetryBatchWorker || new TelemetryBatchWorker({
    telemetryRepo,
    redisStateCache: redisStateCacheService
  });
  if (options.startWorkers) {
    telemetryBatchWorker.start();
  }

  const commandService = new DeviceCommandService({
    commandRepo, outboxRepo, deviceRepo, deviceStateRepo, auditRepo,
    mqttTransport,
    eventBus,
    redisStateCacheService
  });

  const sceneService = options.sceneService || new SceneService({
    sceneRepo, homeAuthService, deviceCommandService: commandService, eventBus, logRepo
  });

  const automationService = options.automationService || new AutomationService({
    automationRepo,
    homeAuthService,
    deviceCommandService: commandService,
    deviceStateRepo,
    eventBus,
    logRepo,
    telemetryRepo,
    aggregateRepo,
    energyExecutionRepo: executionRepo,
    notificationService,
    sceneService
  });

  const energyService = options.energyService || new EnergyService({
    telemetryRepo,
    aggregateRepo,
    thresholdRepo,
    eventRepo: energyEventRepo,
    deviceRepo,
    roomRepo,
    homeRepo,
    notificationService,
    realtimeEventBus: eventBus,
    automationService,
    optimizationRepo,
    tariffRepo,
    tariffPeriodRepo,
    budgetRepo,
    costOptimizationRepo,
    forecastRepo,
    anomalyRepo,
    baselineRepo,
    accuracyRepo,
    efficiencyRepo
  });

  const contextService = options.contextService || new ContextService({
    signalRepo,
    stateRepo: presenceStateRepo,
    contextRepo,
    overrideRepo,
    transitionRepo,
    homeRepo,
    deviceRepo,
    roomRepo,
    userRepo,
    energyService,
    automationService,
    notificationService,
    realtimeEventBus: eventBus
  });

  automationService.setEnergyService(energyService);
  automationService.setContextService(contextService);

  const intelligenceService = options.intelligenceService || new IntelligenceService({
    decisionRepo,
    recommendationRepo,
    outcomeRepo,
    deviceRepo,
    deviceStateRepo,
    roomRepo,
    homeRepo,
    energyService,
    contextService,
    automationService,
    sceneService,
    commandService,
    notificationService,
    realtimeEventBus: eventBus,
    homeAuthService
  });

  // Phase 25 — Reliability Service
  const reliabilityService = options.reliabilityService || new ReliabilityService({
    incidentRepo: reliabilityIncidentRepo,
    diagnosticRepo: reliabilityDiagnosticRepo,
    recoveryRepo: reliabilityRecoveryRepo,
    snapshotRepo: reliabilitySnapshotRepo,
    maintenanceRepo: maintenanceRecRepo,
    deviceRepo,
    deviceStateRepo,
    healthRepo,
    commandService,
    intelligenceService,
    contextService,
    notificationService,
    realtimeEventBus: eventBus,
    homeAuthService
  });

  // Phase 26 — Multi-Protocol Connectivity Service
  const connectivityService = options.connectivityService || new ConnectivityService({
    transportRepo: deviceTransportRepo,
    connectionStateRepo: deviceConnectionStateRepo,
    commissioningRepo: commissioningSessionRepo,
    healthSnapshotRepo: transportHealthSnapshotRepo,
    deviceRepo,
    deviceStateRepo,
    reliabilityService,
    commandService,
    eventBus
  });

  // Phase 27 — Consumer Device Add Service
  const deviceAddService = options.deviceAddService || new DeviceAddService({
    sessionRepo: deviceAddSessionRepo,
    catalogService,
    deviceRepo,
    deviceClaimService,
    connectivityService,
    homeRepo,
    roomRepo,
    auditRepo
  });

  // Phase 28 — Local-First Home Control & Edge Execution Services
  const executionRoutingService = options.executionRoutingService || new ExecutionRoutingService({
    localRouteRepo,
    connectivityService,
    deviceRepo,
    homeAuthService,
    contextService,
    reliabilityService
  });

  const localExecutionService = options.localExecutionService || new LocalExecutionService({
    routingService: executionRoutingService,
    edgeExecutionRepo,
    localRouteRepo,
    deviceRepo,
    deviceStateRepo,
    homeAuthService,
    deviceCommandService: commandService,
    eventBus,
    syncService: options.syncService || null
  });

  const localDiscoveryService = options.localDiscoveryService || new LocalDiscoveryService({
    discoveryRepo: localDiscoveryNodeRepo,
    localRouteRepo,
    deviceRepo,
    deviceCredRepo: null
  });

  const edgeAutomationService = options.edgeAutomationService || new EdgeAutomationService({
    localExecutionService,
    automationService,
    sceneService,
    scheduleRepo,
    automationRepo,
    sceneRepo,
    eventBus
  });

  // Phase 29 — Matter Ecosystem Interoperability Services
  const matterCapabilityMappingService = options.matterCapabilityMappingService || new MatterCapabilityMappingService({
    productCatalogService: catalogService
  });

  const matterCommissioningService = options.matterCommissioningService || new MatterCommissioningService({
    matterDeviceRepo,
    matterFabricRepo,
    externalPlatformLinkRepo,
    capabilityMappingService: matterCapabilityMappingService,
    deviceRepo
  });

  const matterStateSyncService = options.matterStateSyncService || new MatterStateSyncService({
    matterDeviceRepo,
    matterFabricRepo,
    executionRoutingService,
    localExecutionService,
    deviceCommandService: commandService,
    deviceStateRepo,
    eventBus
  });

  const matterIntegrationService = options.matterIntegrationService || new MatterIntegrationService({
    matterDeviceRepo,
    matterFabricRepo,
    externalPlatformLinkRepo,
    commissioningService: matterCommissioningService,
    stateSyncService: matterStateSyncService,
    capabilityMappingService: matterCapabilityMappingService,
    homeAuthService
  });

  // Activate MqttDeviceTransport if not explicitly supplied and not in test environment
  let activeMqttTransport = mqttTransport;

  const ingestionService = new DeviceEventTelemetryIngestionService({
    deviceStateRepo,
    eventRepo,
    commandRepo,
    outboxRepo,
    auditRepo,
    activityLogRepo,
    healthRepo,
    energyService,
    eventBus,
    deviceRepo,
    redisStateCacheService,
    telemetryBatchWorker,
    automationRepo,
    automationService,
    deviceCommandService: commandService,
    mqttTransport: activeMqttTransport
  });
  const isTestEnv = process.env.NODE_ENV === 'test' ||
                    Boolean(process.env.npm_lifecycle_event && process.env.npm_lifecycle_event.includes('test')) ||
                    process.execArgv.includes('--test') ||
                    process.argv.some(a => a.includes('test')) ||
                    options.disableMqtt === true;
  if (!activeMqttTransport && !isTestEnv) {
    try {
      const { MqttDeviceTransport } = require('./services/mqtt-device-transport');
      activeMqttTransport = new MqttDeviceTransport({
        brokerUrl: process.env.MQTT_BROKER_URL || 'mqtt://127.0.0.1:1883',
        onReceipt: (receipt) => commandService.handleCommandReceipt(receipt),
        onState: (state) => ingestionService.handleDeviceState(state),
        onEvent: (event) => ingestionService.handleDeviceEvent(event),
        onTelemetry: (telem) => ingestionService.handleTelemetry(telem),
        onAvailability: (id, av) => ingestionService.handleAvailability(id, av),
      });
      commandService.mqttTransport = activeMqttTransport;
      ingestionService.mqttTransport = activeMqttTransport;
      console.log('[EH Home Server] MqttDeviceTransport initialized & connected to MQTT broker.');
    } catch (mqttErr) {
      console.warn('[EH Home Server] Failed to initialize MqttDeviceTransport:', mqttErr.message);
    }
  }

  const otaService = options.otaService || new OtaService({
    firmwareRepo,
    operationRepo,
    rolloutRepo,
    maintenanceRepo,
    deviceRepo,
    deviceStateRepo,
    homeRepo,
    roomRepo,
    homeAuthService,
    commandService,
    realtimeEventBus: eventBus,
    notificationService,
    productCatalogService: catalogService
  });

  const scheduleService = options.scheduleService || new ScheduleService({
    scheduleRepo, homeAuthService, automationService, sceneService
  });
  const deviceManagementService = options.deviceManagementService || new DeviceManagementService({
    deviceRepo,
    deviceStateRepo,
    homeRepo,
    roomRepo,
    auditRepo,
    activityLogRepo,
    healthRepo,
    commandRepo,
    homeAuthService,
    realtimeEventBus: eventBus,
    productCatalogService: catalogService,
    otaService
  });



  const invitationService = options.invitationService || new InvitationService({
    invitationRepo,
    homeRepo,
    userRepo,
    auditRepo,
    notificationService
  });

  const syncService = options.syncService || new SyncService({
    db,
    userRepo,
    homeRepo,
    roomRepo,
    deviceRepo,
    deviceStateRepo,
    sceneRepo,
    automationRepo,
    scheduleRepo,
    notificationRepo,
    syncRepo,
    homeAuthService
  });

  const dataExportService = options.dataExportService || new DataExportService({
    userRepo,
    homeRepo,
    roomRepo,
    deviceRepo,
    sceneRepo,
    automationRepo,
    scheduleRepo,
    notificationRepo,
    exportRepo
  });

  const dataRetentionService = options.dataRetentionService || new DataRetentionService({ db });

  const schedulerWorker = options.schedulerWorker || new AutomationSchedulerWorker({
    scheduleRepo,
    scheduleService,
    automationRepo,
    automationService
  });
  const notificationDeliveryWorker = options.notificationDeliveryWorker || new NotificationDeliveryWorker({
    notificationRepository: notificationRepo,
    pushProvider
  });

  const { DeviceStaleDetector } = require('./workers/device-stale-detector');
  const deviceStaleDetector = options.deviceStaleDetector || new DeviceStaleDetector({
    db,
    eventBus,
    staleThresholdMs: 90_000
  });

  if (options.startWorkers) {
    schedulerWorker.start();
    notificationDeliveryWorker.start();
    deviceStaleDetector.start(15000);
  }

  // 3. API Routers
  const rateLimiter = options.rateLimiter || new RateLimiter();
  const authRouter = new AuthApiRouter({ authService, rateLimiter });
  const accountRouter = new AccountApiRouter({ authService, homeRepo });
  const invitationRouter = new InvitationApiRouter({ invitationService, userRepo });
  const syncRouter = new SyncApiRouter({ syncService, dataExportService, dataRetentionService });
  const homeDeviceRouter = new HomeDeviceApiRouter({
    homeService,
    floorService,
    roomService,
    deviceService,
    invitationService,
    homeAuthService
  });
  const provisioningRouter = new ProvisioningClaimApiRouter({ provisioningService, deviceClaimService });
  const catalogRouter = new ProductCatalogApiRouter({ catalogService, deviceAddService });
  const otaRouter = new OtaApiRouter({ otaService });
  const energyRouter = new EnergyApiRouter({
    energyService,
    homeAuthService,
    telemetryRepo,
    thresholdRepo,
    eventRepo: energyEventRepo,
    automationService,
    executionRepo,
    optimizationRepo
  });
  const contextRouter = new ContextApiRouter({ contextService, homeAuthService });
  const intelligenceRouter = new IntelligenceApiRouter({ intelligenceService, homeAuthService });
  const reliabilityRouter = new ReliabilityApiRouter({ reliabilityService, homeAuthService });
  const connectivityRouter = new ConnectivityApiRouter({ connectivityService, homeAuthService });
  const edgeControlRouter = new EdgeControlApiRouter({
    routingService: executionRoutingService,
    localExecutionService,
    localDiscoveryService,
    edgeAutomationService,
    edgeExecutionRepo,
    localRouteRepo,
    homeAuthService
  });
  const matterApiRouter = new MatterApiRouter({
    matterIntegrationService,
    matterCommissioningService,
    matterStateSyncService,
    matterCapabilityMappingService,
    homeAuthService
  });
  const automationSceneRouter = new AutomationSceneApiRouter({ sceneService, automationService, scheduleService });
  const deviceManagementRouter = new DeviceManagementApiRouter({
    deviceManagementService,
    db,
    mqttTransport,
    workers: { scheduler: schedulerWorker, notificationDelivery: notificationDeliveryWorker }
  });
  const notificationRouter = new NotificationApiRouter({
    notificationRepository: notificationRepo,
    notificationService,
    homeAuthorizationService: homeAuthService
  });
  const operationsAuditService = options.operationsAuditService || new OperationsAuditService({
    operationalEventRepo,
    securityAuditRepo,
    auditRepo
  });
  const operationTraceService = options.operationTraceService || new OperationTraceService({
    operationalEventRepo
  });
  const systemHealthService = options.systemHealthService || new SystemHealthService({
    db,
    systemHealthRepo
  });
  const operationsMetricsService = options.operationsMetricsService || new OperationsMetricsService({
    operationalEventRepo
  });
  const operationsRouter = new OperationsApiRouter({
    operationsAuditService,
    operationTraceService,
    systemHealthService,
    operationsMetricsService,
    homeAuthorizationService: homeAuthService
  });

  // Phase 32 — Secure Device Identity, Trust & Credential Lifecycle
  const deviceTrustRepo = options.deviceTrustRepo || new DeviceTrustRepository(db);
  const deviceTrustService = options.deviceTrustService || new DeviceTrustService({
    deviceTrustRepo,
    deviceRepo,
    securityAuditRepo,
    operationalEventService: operationsAuditService,
    notificationService
  });
  commandService.deviceTrustService = deviceTrustService;
  otaService.deviceTrustService = deviceTrustService;
  const deviceTrustRouter = new DeviceTrustApiRouter({
    deviceTrustService,
    homeAuthorizationService: homeAuthService,
    deviceRepo
  });

  // Phase 33 — Disaster Recovery, Backup & State Resilience
  const recoveryRepo = options.recoveryRepo || new RecoveryRepository(db);
  const recoveryService = options.recoveryService || new RecoveryService({
    db,
    recoveryRepo,
    backupProvider: options.backupProvider || backupProvider,
    deviceTrustService,
    operationsAuditService,
    notificationService
  });
  const recoveryRouter = new RecoveryApiRouter({
    recoveryService,
    recoveryRepo
  });

  // Phase 34 — Production Deployment & Operational Readiness
  const operationalReadinessService = options.operationalReadinessService || new OperationalReadinessService({
    db,
    config: options.config || {},
    mqttTransport: options.mqttTransport || null,
    redisClient: options.redisClient || null,
    pushProvider,
    backupProvider,
    initialState: options.initialLifecycleState || 'READY',
    workers: {
      scheduler: schedulerWorker,
      notificationDelivery: notificationDeliveryWorker,
      ...(options.workers || {})
    },
    systemHealthService: systemHealthService
  });
  const operationalReadinessRouter = new OperationalReadinessRouter({
    operationalReadinessService,
    homeAuthorizationService: homeAuthService
  });

  // Phase 41 — Production Device Fleet Management & Safe OTA Rollout
  const fleetFirmwareRepo = options.fleetFirmwareRepo || new FleetFirmwareRepository(db);
  const firmwareReleaseService = options.firmwareReleaseService || new FirmwareReleaseService({
    firmwareRepo,
    operationsAuditService,
    notificationService
  });
  const otaEligibilityService = options.otaEligibilityService || new OtaEligibilityService({
    deviceTrustService,
    productCatalogService: catalogService,
    deviceStateRepo,
    deviceRepo
  });
  const fleetFirmwareService = options.fleetFirmwareService || new FleetFirmwareService({
    fleetFirmwareRepo,
    deviceRepo,
    deviceStateRepo,
    operationsAuditService,
    notificationService
  });
  const otaRolloutService = options.otaRolloutService || new OtaRolloutService({
    rolloutRepo,
    firmwareReleaseService,
    otaEligibilityService,
    fleetFirmwareService,
    fleetFirmwareRepo,
    deviceRepo,
    commandService,
    otaService,
    operationsAuditService,
    notificationService,
    realtimeEventBus: eventBus
  });
  const fleetAdminRouter = new FleetAdminApiRouter({
    firmwareReleaseService,
    otaRolloutService,
    fleetFirmwareService,
    fleetFirmwareRepo
  });

  // Phase 43 — Production Observability, Monitoring & Incident Response
  const platformIncidentRepo = options.platformIncidentRepo || new PlatformIncidentRepository(db);
  const platformAlertRepo = options.platformAlertRepo || new PlatformAlertRepository(db);
  const structuredLogger = options.logger || new StructuredLogger({ serviceName: 'eh-backend' });
  const metricsService = options.metricsService || new MetricsService();
  const alertRulesService = options.alertRulesService || new AlertRulesService({
    alertRepository: platformAlertRepo,
    notificationService,
    logger: structuredLogger
  });
  const incidentService = options.incidentService || new IncidentService({
    incidentRepository: platformIncidentRepo,
    alertRepository: platformAlertRepo,
    operationalEventRepository: operationalEventRepo,
    securityAuditRepository: securityAuditRepo,
    fleetRepository: fleetFirmwareRepo,
    notificationService,
    logger: structuredLogger
  });
  const observabilityRouter = new ObservabilityApiRouter({
    metricsService,
    alertRulesService,
    incidentService,
    logger: structuredLogger
  });

  const commandHandlers = buildCommandRouteHandlers({ commandService, deviceStateRepo, commandRepo });
  const hubGatewayService = options.hubGatewayService || new HubGatewayService({
    eventBus,
    deviceStateRepo,
    firmwareRepo,
  });
  const hubApiRouter = new HubApiRouter(hubGatewayService, homeAuthService);
  const realtimeStreamRouter = new RealtimeStreamRouter({
    eventBus,
    authService,
    homeAuthService,
  });
  const supportTickets = [];

  /**
   * Main Request Handler
   */
  async function handleRequest(req, res) {
    const startTime = Date.now();
    const correlationId = req.headers['x-correlation-id'] || req.headers['x-request-id'] || `req-${crypto.randomUUID()}`;
    res.correlationId = correlationId;
    if (typeof res.setHeader === 'function') {
      res.setHeader('X-Correlation-ID', correlationId);
    }

    try {
      // Strip spoofable internal role/user/proxy override headers from external HTTP callers
      if (req.headers) {
        delete req.headers['x-admin-role'];
        delete req.headers['x-operator-role'];
        delete req.headers['x-diagnostic-role'];
        delete req.headers['x-user-role'];
        delete req.headers['x-user-id'];
        delete req.headers['x-home-id'];
        delete req.headers['x-internal-proxy-auth'];
        delete req.headers['x-client-cert-fingerprint'];
      }
      const parsedUrl = new URL(req.url, 'http://127.0.0.1');
      const pathname = parsedUrl.pathname;
      const method = req.method.toUpperCase();
      const query = Object.fromEntries(parsedUrl.searchParams.entries());

    // 0. Handle CORS Preflight (OPTIONS)
    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Correlation-ID, X-Request-ID, Accept',
        'Access-Control-Max-Age': '86400',
        'Content-Length': '0'
      });
      return res.end();
    }

    // 0. Public Operational Readiness & Health Probes
    if (
      pathname === '/health' ||
      pathname === '/api/v1/health' ||
      pathname.startsWith('/health/') ||
      pathname.startsWith('/api/v1/health/')
    ) {
      const probeResult = await operationalReadinessRouter.handle(method, pathname, {}, req.headers, query);
      if (probeResult) {
        metricsService.recordApiRequest({ method, route: pathname, statusCode: probeResult.status, durationMs: Date.now() - startTime });
        return sendJsonResponse(res, probeResult.status, probeResult.body);
      }
    }

    // 2. Parse JSON body safely
    let body = {};
    try {
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        body = await parseJsonBody(req);
      }
    } catch (err) {
      return sendJsonResponse(res, err.statusCode || 400, {
        success: false,
        error: { code: 'INVALID_JSON', message: err.message },
        timestamp: new Date().toISOString()
      });
    }

    // 3. Route to Auth Router if auth path
    if (pathname.startsWith('/api/v1/auth/')) {
      const remoteAddress = (req.headers && req.headers['x-forwarded-for']) || (req.socket && req.socket.remoteAddress) || '127.0.0.1';
      const result = await authRouter.handle(method, pathname, body, req.headers, remoteAddress);
      return sendJsonResponse(res, result.status, result.body);
    }

    // 4. Check Public Route vs Authenticated Route
    if (!isPublicRoute(method, pathname)) {
      const authResult = authMiddleware(req, res);
      if (authResult && authResult.status === 401) {
        return sendJsonResponse(res, 401, authResult.body);
      }
    }

    // 4.2. Route Authenticated Admin Operations & Diagnostics (after Bearer JWT verification)
    if (pathname.startsWith('/api/v1/admin/operations/')) {
      const trustedOpsHeaders = {
        ...req.headers,
        ...(req.user ? { 'x-user-id': req.user.id, 'x-user-role': req.user.role || 'USER' } : {})
      };
      const opsProbeResult = await operationalReadinessRouter.handle(method, pathname, body, trustedOpsHeaders, query);
      if (opsProbeResult) {
        metricsService.recordApiRequest({ method, route: pathname, statusCode: opsProbeResult.status, durationMs: Date.now() - startTime });
        return sendJsonResponse(res, opsProbeResult.status, opsProbeResult.body);
      }
    }

    // 4.5. Route to Account Router (requires auth)
    if (pathname.startsWith('/api/v1/account')) {
      const actorContext = { userId: req.user ? req.user.id : null };
      const result = await accountRouter.handle(method, pathname, body, req.headers, actorContext);
      return sendJsonResponse(res, result.status, result.body);
    }

    // 4.6. Route to Invitations Router (requires auth)
    if (pathname.startsWith('/api/v1/invitations')) {
      const actorContext = { userId: req.user ? req.user.id : null };
      const result = await invitationRouter.handle(method, pathname, body, req.headers, actorContext);
      return sendJsonResponse(res, result.status, result.body);
    }

    // 5. Membership Authorization & Capability Enforcement for Home/Device/Command routes
    if (req.user) {
      const userId = req.user.id;
      let homeIdParam = null;
      let deviceIdParam = null;

      // Extract homeId from url if present (/api/v1/homes/:homeId/...)
      const homeMatch = pathname.match(/^\/api\/v1\/homes\/([^\/]+)/);
      if (homeMatch && homeMatch[1] && homeMatch[1] !== 'register') {
        homeIdParam = homeMatch[1];
      }

      // Extract deviceId from url if present (/api/v1/devices/:deviceId/...)
      const deviceMatch = pathname.match(/^\/api\/v1\/devices\/([^\/]+)/);
      if (deviceMatch && deviceMatch[1] && deviceMatch[1] !== 'register' && deviceMatch[1] !== 'confirm-provisioning' && !pathname.endsWith('/claim')) {
        deviceIdParam = deviceMatch[1];
      }

      if (!homeIdParam && pathname === '/api/v1/devices/register' && body && body.homeId) {
        homeIdParam = body.homeId;
      }

      // Enforce membership on standalone /api/v1/rooms/:roomId mutations (prevent cross-home IDOR)
      const standaloneRoomMatch = pathname.match(/^\/api\/v1\/rooms\/([^\/]+)$/);
      if (!homeIdParam && standaloneRoomMatch && (method === 'PATCH' || method === 'DELETE')) {
        const targetRoom = await roomService.getRoom(standaloneRoomMatch[1]);
        if (!targetRoom) {
          return sendJsonResponse(res, 404, {
            success: false,
            error: { code: 'NOT_FOUND', message: `Room ${standaloneRoomMatch[1]} not found` },
            timestamp: new Date().toISOString()
          });
        }
        homeIdParam = targetRoom.home_id;
      }

      if (pathname === '/api/v1/commands/send') {
        if (body.deviceId) deviceIdParam = body.deviceId;
        if (body.homeId) homeIdParam = body.homeId;
      }

      // If accessing a specific home or device, enforce membership authorization
      if (homeIdParam || deviceIdParam) {
        let requiredCapability = null;
        if (pathname === '/api/v1/commands/send' && method === 'POST') {
          requiredCapability = 'canControlDevices';
        } else if (pathname.includes('/scenes') && method === 'POST' && pathname.endsWith('/execute')) {
          requiredCapability = 'canExecuteAutomations';
        } else if (pathname.startsWith('/api/v1/homes/') && pathname.endsWith('/transfer-ownership') && method === 'POST') {
          requiredCapability = 'canTransferOwnership';
        } else if (pathname.startsWith('/api/v1/homes/') && !pathname.includes('/', 15) && method === 'DELETE') {
          requiredCapability = 'canDeleteHome';
        } else if (pathname.startsWith('/api/v1/homes/') && !pathname.includes('/', 15) && method === 'PATCH') {
          requiredCapability = 'canManageHome';
        } else if ((pathname.includes('/rooms') || pathname.includes('/floors')) && method === 'POST') {
          requiredCapability = 'canManageHome';
        } else if (pathname.includes('/members') && (method === 'POST' || method === 'PATCH' || method === 'DELETE')) {
          requiredCapability = 'canManageMembers';
        } else if (pathname.includes('/invitations') && (method === 'POST' || method === 'DELETE')) {
          requiredCapability = 'canManageMembers';
        } else if (pathname.startsWith('/api/v1/devices/') && pathname.includes('/channels') && (method === 'PATCH' || method === 'POST' || method === 'DELETE')) {
          requiredCapability = 'canManageDevices';
        } else if (pathname.startsWith('/api/v1/devices/') && (pathname.endsWith('/unclaim') || pathname.endsWith('/reset')) && method === 'POST') {
          requiredCapability = 'canManageDevices';
        }

        const authCheck = await homeAuthService.authorizeRequest({
          userId,
          homeId: homeIdParam,
          deviceId: deviceIdParam,
          requiredCapability
        });

        if (!authCheck.isAuthorized) {
          return sendJsonResponse(res, authCheck.statusCode || 403, {
            success: false,
            error: { code: 'FORBIDDEN', message: authCheck.message },
            timestamp: new Date().toISOString()
          });
        }

        // Enrich actorContext for downstream handlers (e.g. DeviceCommandService)
        req.actorContext = {
          userId,
          homeId: authCheck.homeId,
          role: authCheck.role,
          permissions: authCheck.permissions
        };
      }
    }

    // 6. Route to Command Handlers
    if (pathname === '/api/v1/commands/send' && method === 'POST') {
      const rateLimitKey = req.user ? req.user.id : (req.socket && req.socket.remoteAddress) || 'anon';
      const limitCheck = rateLimiter.isRateLimited(rateLimitKey, 'commands');
      if (limitCheck.limited) {
        return sendJsonResponse(res, 429, {
          success: false,
          error: {
            code: 'TOO_MANY_REQUESTS',
            message: `Rate limit exceeded for device commands. Please retry in ${limitCheck.retryAfterSeconds}s`
          },
          retryAfter: limitCheck.retryAfterSeconds,
          timestamp: new Date().toISOString()
        });
      }

      req.body = body;
      req.params = {};
      const fakeRes = createResponseWrapper(res);
      await commandHandlers.sendCommand(req, fakeRes);
      return;
    }

    if (pathname.startsWith('/api/v1/commands/') && method === 'GET') {
      const commandId = pathname.replace('/api/v1/commands/', '');
      req.params = { commandId };
      const fakeRes = createResponseWrapper(res);
      await commandHandlers.getCommand(req, fakeRes);
      return;
    }

    if (pathname.startsWith('/api/v1/devices/') && pathname.endsWith('/state') && method === 'GET') {
      const deviceId = pathname.replace('/api/v1/devices/', '').replace('/state', '');
      req.params = { deviceId };
      const fakeRes = createResponseWrapper(res);
      await commandHandlers.getDeviceState(req, fakeRes);
      return;
    }

    // 7. Route to Catalog & Consumer Device Add Router
    if (
      pathname.startsWith('/api/v1/products') ||
      pathname.startsWith('/api/v1/product-variants') ||
      pathname.startsWith('/api/v1/capabilities') ||
      pathname.startsWith('/api/v1/device-add')
    ) {
      const actorContext = req.user ? { userId: req.user.id } : (req.actorContext || null);
      const result = await catalogRouter.handle(method, pathname, query, body, actorContext);
      return sendJsonResponse(res, result.status, result.body);
    }

    // 8. Route to Provisioning & Claim Router
    if (pathname.startsWith('/api/v1/provisioning/') || (pathname.startsWith('/api/v1/devices/') && (pathname.endsWith('/claim') || pathname.endsWith('/unclaim') || pathname.endsWith('/reset') || pathname.endsWith('/confirm-provisioning')))) {
      const remoteAddress = (req.socket && req.socket.remoteAddress) || '';
      const actorUserId = req.user ? req.user.id : (req.actorContext ? req.actorContext.userId : null);
      const result = await provisioningRouter.handle(method, pathname, { ...body, actorUserId }, req.headers, remoteAddress);
      return sendJsonResponse(res, result.status, result.body);
    }

    // 8.5. Route to OTA & Fleet Router
    if (pathname.startsWith('/api/v1/ota/binaries/') && (method === 'GET' || method === 'HEAD')) {
      return otaRouter.handleBinaryDownload(req, res, pathname);
    }
    if (pathname.startsWith('/api/v1/ota') || pathname.startsWith('/api/v1/fleet')) {
      const result = await otaRouter.handle(method, pathname, body, query, req.user);
      return sendJsonResponse(res, result.status, result.body);
    }

    // 8.55. Route to Energy Intelligence & Telemetry Router (Phase 19)
    if (pathname.startsWith('/api/v1/energy')) {
      const actorContext = req.user ? { userId: req.user.id } : (req.actorContext || null);
      const result = await energyRouter.handleRequest({ method, path: pathname, query, body }, actorContext);
      return sendJsonResponse(res, result.statusCode, result.body);
    }

    // 8.56. Route to Context & Presence Router (Phase 23)
    if (pathname.startsWith('/api/v1/context')) {
      const actorContext = req.user ? { userId: req.user.id } : (req.actorContext || null);
      const result = await contextRouter.handleRequest({ method, path: pathname, query, body }, actorContext);
      return sendJsonResponse(res, result.statusCode, result.body);
    }

    // 8.57. Route to Smart Home Intelligence & Unified Decision Router (Phase 24)
    if (pathname.startsWith('/api/v1/intelligence')) {
      const actorContext = req.user ? { userId: req.user.id } : (req.actorContext || null);
      const result = await intelligenceRouter.handleRequest({ method, path: pathname, query, body }, actorContext);
      return sendJsonResponse(res, result.statusCode, result.body);
    }

    // 8.58. Route to Reliability & Self-Healing Router (Phase 25)
    if (pathname.startsWith('/api/v1/reliability')) {
      const actorContext = req.user ? { userId: req.user.id } : (req.actorContext || null);
      const result = await reliabilityRouter.handleRequest({ method, path: pathname, query, body }, actorContext);
      return sendJsonResponse(res, result.statusCode, result.body);
    }

    // 8.59. Route to Multi-Protocol Connectivity Router (Phase 26)
    if (pathname.startsWith('/api/v1/connectivity')) {
      const actorContext = req.user ? { userId: req.user.id } : (req.actorContext || null);
      const result = await connectivityRouter.handleRequest({ method, path: pathname, query, body }, actorContext);
      return sendJsonResponse(res, result.statusCode, result.body);
    }

    // 8.595. Route to Edge Control & Local-First Execution Router (Phase 28)
    if (
      pathname.startsWith('/api/v1/edge') ||
      (pathname.startsWith('/api/v1/devices/') && pathname.endsWith('/execute')) ||
      (pathname.startsWith('/api/v1/devices/') && pathname.endsWith('/local-connectivity')) ||
      (pathname.startsWith('/api/v1/homes/') && pathname.includes('/local-'))
    ) {
      const actorContext = req.user ? { userId: req.user.id } : (req.actorContext || null);
      const result = await edgeControlRouter.handleRequest({ method, path: pathname, query, body }, actorContext);
      return sendJsonResponse(res, result.statusCode, result.body);
    }

    // 8.596. Route to Matter & Multi-Platform Integration Router (Phase 29)
    if (
      pathname.startsWith('/api/v1/matter') ||
      (pathname.startsWith('/api/v1/devices/') && pathname.includes('/matter')) ||
      (pathname.startsWith('/api/v1/devices/') && pathname.includes('/integrations')) ||
      (pathname.startsWith('/api/v1/homes/') && pathname.includes('/integrations'))
    ) {
      const matterActor = req.user
        ? {
            userId: req.user.id,
            homeId: (req.actorContext && req.actorContext.homeId) || (body && body.homeId) || (query && query.homeId) || null,
            role: (req.actorContext && req.actorContext.role) || req.user.role || 'USER'
          }
        : null;
      const result = await matterApiRouter.handleRequest(method, pathname, body, req.headers || {}, matterActor);
      return sendJsonResponse(res, result.statusCode, result.body);
    }

    // 8.6. Route to Automation, Scene, and Schedule Router
    if (
      pathname.includes('/scenes') ||
      pathname.includes('/automations') ||
      pathname.includes('/schedules') ||
      pathname.includes('/automation-history')
    ) {
      if (req.user) {
        query.userId = req.user.id;
      }
      const result = await automationSceneRouter.handle(method, pathname, body, req.headers, query);
      if (result) {
        return sendJsonResponse(res, result.status, result.body);
      }
    }

    // 8.7. Route to Device Management & Health Observability Router
    if (
      pathname.startsWith('/api/v1/health') ||
      pathname.includes('/details') ||
      pathname.includes('/diagnostics') ||
      pathname.includes('/activity') ||
      pathname.includes('/rename') ||
      pathname.includes('/move') ||
      (pathname.startsWith('/api/v1/homes/') && pathname.includes('/devices/') && method === 'DELETE')
    ) {
      if (req.user) {
        query.userId = req.user.id;
      }
      const devMgmtResult = await deviceManagementRouter.handle(method, pathname, body, req.headers, query);
      if (devMgmtResult) {
        return sendJsonResponse(res, devMgmtResult.status, devMgmtResult.body);
      }
    }

    // 8.79. Authenticated Support Tickets
    if (pathname === '/api/v1/support/tickets') {
      if (!req.user || !req.user.id) {
        return sendJsonResponse(res, 401, { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
      }
      if (method === 'GET') {
        const mine = supportTickets.filter(t => t.userId === req.user.id);
        return sendJsonResponse(res, 200, { success: true, data: mine });
      }
      if (method === 'POST') {
        const subject = (body.subject || '').toString().trim();
        const message = (body.message || '').toString().trim();
        if (!subject || !message) {
          return sendJsonResponse(res, 400, { success: false, error: { code: 'INVALID_INPUT', message: 'subject and message are required' } });
        }
        const ticket = {
          id: `tkt_${crypto.randomBytes(6).toString('hex')}`,
          userId: req.user.id,
          email: req.user.email || null,
          category: (body.category || 'general').toString(),
          subject,
          message,
          diagnostics: body.diagnostics || null,
          status: 'OPEN',
          createdAt: new Date().toISOString(),
        };
        supportTickets.unshift(ticket);
        if (supportTickets.length > 500) supportTickets.pop();
        return sendJsonResponse(res, 201, { success: true, data: ticket });
      }
    }

    // 8.8. Route to Notifications Router
    if (
      pathname.startsWith('/api/v1/notifications') ||
      pathname.startsWith('/api/v1/admin/notifications') ||
      pathname.startsWith('/api/v1/users/me/notification')
    ) {
      if (req.user) {
        query.userId = req.user.id;
        if (req.user.role) query.userRole = req.user.role;
      }
      const notifResult = await notificationRouter.handle(method, pathname, body, req.headers, query);
      if (notifResult) {
        return sendJsonResponse(res, notifResult.status, notifResult.body);
      }
    }

    // 8.8b. Route to Operations & Observability Router (Phase 31)
    if (pathname.startsWith('/api/v1/operations')) {
      if (req.user) {
        query.userId = req.user.id;
        if (req.user.role) query.userRole = req.user.role;
      }
      const opsResult = await operationsRouter.handle(method, pathname, body, req.headers, query);
      if (opsResult) {
        return sendJsonResponse(res, opsResult.status, opsResult.body);
      }
    }

    // 8.8c. Route to Device Trust & Security Router (Phase 32)
    if (
      pathname.startsWith('/api/v1/admin/device-trust') ||
      (pathname.startsWith('/api/v1/devices/') && (
        pathname.endsWith('/trust') ||
        pathname.endsWith('/quarantine') ||
        pathname.endsWith('/revoke') ||
        pathname.endsWith('/restore-trust') ||
        pathname.includes('/credentials') ||
        pathname.endsWith('/factory-reset-reconcile') ||
        pathname.endsWith('/security-history')
      ))
    ) {
      if (req.user) {
        query.userId = req.user.id;
        if (req.user.role) query.userRole = req.user.role;
      }
      const trustResult = await deviceTrustRouter.handle(method, pathname, body, req.headers, query);
      if (trustResult) {
        return sendJsonResponse(res, trustResult.status, trustResult.body);
      }
    }

    // 8.8d. Route to Disaster Recovery Router (Phase 33)
    if (
      pathname.startsWith('/api/v1/admin/recovery') ||
      pathname.startsWith('/api/v1/recovery') ||
      pathname.startsWith('/api/v1/backups') ||
      pathname.startsWith('/api/v1/storage/backups')
    ) {
      if (req.user) {
        query.userId = req.user.id;
        if (req.user.role) query.userRole = req.user.role;
      }
      let targetPath = pathname;
      if (pathname.startsWith('/api/v1/recovery')) {
        targetPath = '/api/v1/admin' + pathname.slice('/api/v1'.length);
      } else if (pathname.startsWith('/api/v1/backups')) {
        targetPath = '/api/v1/admin/recovery' + pathname.slice('/api/v1'.length);
      } else if (pathname.startsWith('/api/v1/storage/backups')) {
        targetPath = '/api/v1/admin/recovery' + pathname.slice('/api/v1/storage'.length);
      }
      const recoveryResult = await recoveryRouter.handle(method, targetPath, body, req.headers, query);
      if (recoveryResult) {
        return sendJsonResponse(res, recoveryResult.status, recoveryResult.body);
      }
    }

    // 8.8e. Route to Fleet Management & Safe OTA Rollout Router (Phase 41)
    if (
      pathname.startsWith('/api/v1/admin/firmware') ||
      pathname.startsWith('/api/v1/admin/ota') ||
      pathname.startsWith('/api/v1/admin/fleet')
    ) {
      const rateLimitKey = req.user ? req.user.id : (req.socket && req.socket.remoteAddress) || 'anon';
      const limitCheck = rateLimiter.isRateLimited(rateLimitKey, 'admin');
      if (limitCheck.limited) {
        metricsService.recordRateLimitHit({ route: pathname });
        return sendJsonResponse(res, 429, {
          success: false,
          error: {
            code: 'TOO_MANY_REQUESTS',
            message: `Rate limit exceeded for administrative operations. Please retry in ${limitCheck.retryAfterSeconds}s`
          },
          retryAfter: limitCheck.retryAfterSeconds,
          timestamp: new Date().toISOString()
        });
      }

      const fleetResult = await fleetAdminRouter.handle(method, pathname, body, query, req.user);
      if (fleetResult) {
        metricsService.recordApiRequest({ method, route: pathname, statusCode: fleetResult.status, durationMs: Date.now() - startTime });
        return sendJsonResponse(res, fleetResult.status, fleetResult.body);
      }
    }

    // 8.8f. Route to Observability & Incident Response Router (Phase 43)
    if (pathname.startsWith('/api/v1/admin/observability')) {
      const rateLimitKey = req.user ? req.user.id : (req.socket && req.socket.remoteAddress) || 'anon';
      const limitCheck = rateLimiter.isRateLimited(rateLimitKey, 'admin');
      if (limitCheck.limited) {
        metricsService.recordRateLimitHit({ route: pathname });
        return sendJsonResponse(res, 429, {
          success: false,
          error: {
            code: 'TOO_MANY_REQUESTS',
            message: `Rate limit exceeded for administrative operations. Please retry in ${limitCheck.retryAfterSeconds}s`
          },
          retryAfter: limitCheck.retryAfterSeconds,
          timestamp: new Date().toISOString()
        });
      }

      const obsResult = await observabilityRouter.handle(method, pathname, body, query, req.user, req.headers);
      if (obsResult) {
        metricsService.recordApiRequest({ method, route: pathname, statusCode: obsResult.status, durationMs: Date.now() - startTime });
        return sendJsonResponse(res, obsResult.status, obsResult.body);
      }
    }

    // 8.9. Route to Sync & Data Export Router
    if (pathname.startsWith('/api/v1/sync')) {
      const responseWrapper = createResponseWrapper(res);
      req.body = body;
      req.query = query;
      if (pathname === '/api/v1/sync/bootstrap' && method === 'GET') {
        return syncRouter.handleBootstrap(req, responseWrapper);
      }
      if (pathname === '/api/v1/sync/reconcile' && method === 'POST') {
        return syncRouter.handleReconcile(req, responseWrapper);
      }
      if (pathname === '/api/v1/sync/export' && method === 'GET') {
        return syncRouter.handleExport(req, responseWrapper);
      }
    }

    // 8.94. Mount Home Realtime SSE Stream (/api/v1/homes/:homeId/stream)
    const homeStreamMatch = pathname.match(/^\/api\/v1\/homes\/([^/]+)\/stream$/);
    if (method === 'GET' && homeStreamMatch) {
      req._queryParams = query;
      return realtimeStreamRouter.handleStream(req, res, decodeURIComponent(homeStreamMatch[1]));
    }

    // 8.95. Route to Cloud <-> Smart Hub Gateway Router
    if (pathname === '/api/v1/hubs' || pathname.startsWith('/api/v1/hubs/')) {
      const streamMatch = pathname.match(/^\/api\/v1\/hubs\/([^/]+)\/stream$/);
      if (method === 'GET' && streamMatch) {
        return hubApiRouter.handleStream(req, res, decodeURIComponent(streamMatch[1]), query);
      }
      const hubResult = await hubApiRouter.handle(method, pathname, body, query, req.user, req.headers || {});
      if (hubResult) {
        return sendJsonResponse(res, hubResult.status, hubResult.body);
      }
    }

    // 9. Route to Home & Device Domain Router
    if (
      pathname.startsWith('/api/v1/homes') ||
      pathname.startsWith('/api/v1/devices') ||
      pathname.startsWith('/api/v1/rooms') ||
      pathname.startsWith('/api/v1/floors')
    ) {
      if (req.user) {
        query.userId = req.user.id;
        query.actorContext = req.actorContext || { userId: req.user.id };
      }
      const result = await homeDeviceRouter.handle(method, pathname, body, query);
      return sendJsonResponse(res, result.status, result.body);
    }

    // 10. Fallthrough 404
    return sendJsonResponse(res, 404, {
      success: false,
      error: { code: 'NOT_FOUND', message: `Route ${method} ${pathname} not found` },
      timestamp: new Date().toISOString()
    });
    } catch (err) {
      console.error(`[EH Home Backend] [${correlationId}] Internal Server Error:`, err);
      if (!res.headersSent) {
        sendJsonResponse(res, 500, {
          success: false,
          error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: process.env.NODE_ENV === 'production' ? 'Internal server error' : (err.message || 'Unknown internal error')
          },
          correlationId,
          timestamp: new Date().toISOString()
        });
      }
    }
  }

  return {
    handleRequest,
    services: {
      db,
      authService,
      homeService,
      floorService,
      roomService,
      deviceService,
      provisioningService,
      deviceClaimService,
      catalogService,
      commandService,
      ingestionService,
      mqttTransport: activeMqttTransport,
      eventBus,
      otaService,
      sceneService,
      automationService,
      scheduleService,
      deviceManagementService,
      notificationService,
      invitationService,
      syncService,
      dataExportService,
      dataRetentionService,
      energyService,
      contextService,
      intelligenceService,
      reliabilityService,
      connectivityService,
      deviceAddService,
      executionRoutingService,
      localExecutionService,
      localDiscoveryService,
      edgeAutomationService,
      matterCapabilityMappingService,
      matterCommissioningService,
      matterStateSyncService,
      matterIntegrationService,
      pushProvider,
      schedulerWorker,
      notificationDeliveryWorker,
      recoveryService,
      deviceTrustService,
      operationalReadinessService,
      // Phase 43 Services
      metricsService,
      alertRulesService,
      incidentService,
      redisStateCacheService,
      telemetryBatchWorker,
      hubGatewayService,
      logger: structuredLogger,
      db
    },
    repositories: {
      userRepo, homeRepo, roomRepo, productRepo, capRepo, deviceRepo,
      deviceStateRepo, commandRepo, eventRepo, auditRepo, outboxRepo,
      provisioningRepo, refreshTokenRepo, sceneRepo, automationRepo,
      scheduleRepo, logRepo, activityLogRepo, healthRepo, notificationRepo,
      invitationRepo, syncRepo, exportRepo,
      firmwareRepo, operationRepo, rolloutRepo, maintenanceRepo,
      telemetryRepo, aggregateRepo, thresholdRepo, energyEventRepo,
      executionRepo, optimizationRepo,
      tariffRepo, tariffPeriodRepo, budgetRepo, costOptimizationRepo,
      forecastRepo, anomalyRepo, baselineRepo, accuracyRepo, efficiencyRepo,
      signalRepo, presenceStateRepo, contextRepo, overrideRepo, transitionRepo,
      decisionRepo, recommendationRepo, outcomeRepo,
      reliabilityIncidentRepo, reliabilityDiagnosticRepo, reliabilityRecoveryRepo,
      reliabilitySnapshotRepo, maintenanceRecRepo,
      // Phase 26 Repositories
      deviceTransportRepo, deviceConnectionStateRepo, commissioningSessionRepo,
      transportHealthSnapshotRepo,
      // Phase 27 Repositories
      deviceAddSessionRepo,
      // Phase 28 Repositories
      localRouteRepo,
      edgeExecutionRepo,
      localDiscoveryNodeRepo,
      // Phase 29 Repositories
      matterDeviceRepo,
      matterFabricRepo,
      externalPlatformLinkRepo,
      // Phase 33 Repositories
      recoveryRepo,
      // Phase 43 Repositories
      platformIncidentRepo,
      platformAlertRepo
    },
    contextApiRouter: contextRouter,
    intelligenceApiRouter: intelligenceRouter,
    reliabilityApiRouter: reliabilityRouter,
    connectivityApiRouter: connectivityRouter,
    edgeControlApiRouter: edgeControlRouter,
    matterApiRouter: matterApiRouter,
    energyApiRouter: energyRouter,
    catalogApiRouter: catalogRouter,
    recoveryApiRouter: recoveryRouter,
    operationalReadinessRouter,
    observabilityApiRouter: observabilityRouter
  };
}

/**
 * Helper response wrapper to interface with Express-style req/res handlers
 */
function createResponseWrapper(res) {
  let statusCode = 200;
  return {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      sendJsonResponse(res, statusCode, body);
    }
  };
}

module.exports = { createApp, isPublicRoute };
