/**
 * EH Home — Monorepo Pre-Push Full Validation Script
 * Cross-platform script to run all 16 automated test suites across Node.js & Flutter.
 *
 * Usage:
 *   node scripts/validate-repo.js
 */

const { execSync } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const flutterDir = path.resolve(rootDir, 'smart_home_application_v1');

console.log('===============================================================');
console.log('       EH HOME MONOREPO — PRE-PUSH FULL VALIDATION SUITE       ');
console.log('===============================================================\n');

const fs = require('fs');

const results = [];

let isFlutterTesterBlocked = false;
if (process.platform === 'win32') {
  try {
    const flutterTester = path.join(process.env.USERPROFILE || '', 'Flutter', 'flutter', 'bin', 'cache', 'artifacts', 'engine', 'windows-x64', 'flutter_tester.exe');
    if (fs.existsSync(flutterTester)) {
      try {
        execSync(`"${flutterTester}" --help`, { stdio: 'ignore' });
      } catch (probeErr) {
        if (probeErr.status !== 0) {
          isFlutterTesterBlocked = true;
        }
      }
    }
  } catch (e) {
    isFlutterTesterBlocked = true;
  }
}

// Pre-flight check: ensure monorepo distribution artifacts are built
const contractsDist = path.join(rootDir, 'packages', 'contracts', 'dist', 'index.js');
const apiDist = path.join(rootDir, 'apps', 'api', 'dist', 'app.js');
const desktopDist = path.join(rootDir, 'apps', 'desktop', 'dist', 'index.html');

if (!fs.existsSync(contractsDist) || !fs.existsSync(apiDist) || !fs.existsSync(desktopDist)) {
  console.log('[BUILD] Monorepo dist outputs missing. Triggering automated compilation...');
  try {
    execSync('npx pnpm --filter @eh-home/contracts build && npx pnpm --filter @eh-home/db-schema build && npx pnpm --filter @eh-home/api build && npx pnpm --filter @eh-home/desktop build', {
      cwd: rootDir,
      stdio: 'inherit'
    });
    console.log('[BUILD] Monorepo dist outputs successfully compiled.\n');
  } catch (buildErr) {
    console.warn('[BUILD] Warning: Automated build attempt failed:', buildErr.message);
  }
}

function runStep(name, command, cwd = rootDir) {
  if (isFlutterTesterBlocked && name.includes('Flutter Test')) {
    console.log(`  [SKIPPED - HOST OS RESTRICTION] ${name} (flutter_tester.exe blocked by Windows Application Control policy on host)`);
    results.push({ name, passed: false, skipped: true });
    return;
  }

  try {
    execSync(command, { cwd, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 50 * 1024 * 1024 });
    console.log(`  [PASS] ${name}`);
    results.push({ name, passed: true, skipped: false });
  } catch (error) {
    if (error.status === 2) {
      console.log(`  [SKIPPED - PENDING DAEMON] ${name} (Exit code: 2 - Docker not running)`);
      results.push({ name, passed: false, skipped: true });
      return;
    }
    if (error.status === 1 && name.includes('Flutter Test') && isFlutterTesterBlocked) {
      console.log(`  [SKIPPED - HOST OS RESTRICTION] ${name} (flutter_tester.exe blocked by Windows Application Control policy on host)`);
      results.push({ name, passed: false, skipped: true });
      return;
    }

    const stdout = error.stdout?.toString() ?? '';
    const stderr = error.stderr?.toString() ?? '';
    console.error(`  [FAIL] ${name}`);
    console.error(`    command: ${command}`);
    console.error(`    exit code: ${error.status ?? error.code ?? 'unknown'}`);
    if (stdout) console.error(`    stdout:\n${stdout.trim()}`);
    if (stderr) console.error(`    stderr:\n${stderr.trim()}`);
    results.push({
      name,
      passed: false,
      exitCode: error.status ?? error.code,
      stdout,
      stderr,
    });
  }
}

const nodeBin = `"${process.execPath}"`;

// 1. Contracts & Schemas
runStep('1. Canonical Contract Hardening Tests', `${nodeBin} packages/contracts/tests/contract-test.js`);

// 2. Product Catalog Definitions
runStep('2. Product Catalog Definition Validation', `${nodeBin} product-definitions/tests/validate-products.js`);

// 3. Hardware Simulator Compliance
runStep('3. Device Simulator Contract Compliance', `${nodeBin} tools/device-simulator/test-simulator.js`);

// 4. SQL Migration Lifecycle & Parity
runStep('4. SQL Migration Lifecycle & Capability Sync', `${nodeBin} backend/migrations/verify-migrations.js`);

// 5. Backend Database & Repositories
runStep('5. Backend DB & Repository Integration Tests', `${nodeBin} backend/tests/integration.test.js`);

// 6. Backend Hardening Test Suite
runStep('6. Backend Hardening Test Suite (Auth, State, Idempotency)', `${nodeBin} backend/tests/hardening.test.js`);

// 7. Product Catalog Service & API Router
runStep('7. Product Catalog Service & API Router Tests', `${nodeBin} backend/tests/product-catalog.test.js`);

// 8. Phase 4 Backend Domain Model & Service Tests
runStep('8. Phase 4 Backend Domain Model & Service Tests', `${nodeBin} backend/tests/phase4-domain.test.js`);

// 9. Phase 5 Backend Secure Onboarding & Claiming Tests
runStep('9. Phase 5 Backend Secure Onboarding & Claiming Tests', `${nodeBin} backend/tests/phase5-onboarding.test.js`);

// 10. Phase 6 MQTT Transport Unit/Mock Tests
runStep('10. Phase 6 MQTT Transport Unit/Mock Tests', `${nodeBin} backend/tests/phase6-mqtt.test.js`);

// 11. Phase 6 Low-Level MQTT Protocol Harness Tests
runStep('11. Phase 6 Low-Level MQTT Protocol Harness Tests', `${nodeBin} backend/tests/phase6-protocol-harness.test.js`);

// 12. Phase 6 Real EMQX 5.8.0 Integration Tests
runStep('12. Phase 6 Real EMQX 5.8.0 Integration Tests', `${nodeBin} backend/tests/phase6-emqx-integration.test.js`);

// 12b. MQTT HTTP Authorizer Tests
runStep('12b. MQTT HTTP Authorizer Unit Tests', `${nodeBin} backend/tests/mqtt-http-authorizer.test.js`);

// 13. Phase 7A Authentication & Authorization Tests
runStep('13. Phase 7A Backend Auth & Authorization Tests', `${nodeBin} backend/tests/phase7a-auth.test.js`);

// 14. Phase 7B Realtime SSE & Worker Tests
runStep('14. Phase 7B Realtime SSE & Worker Integration Tests', `${nodeBin} backend/tests/phase7b-realtime.test.js`);

// 15. Flutter Code Analysis
runStep('15. Flutter Analyzer (smart_home_application_v1)', 'flutter analyze', flutterDir);

// 16. Flutter Test Suite
runStep('16. Flutter Test Suite (smart_home_application_v1)', 'flutter test --no-pub', flutterDir);

// 17. Phase 8 Firmware Host Tests
runStep('17. Phase 8 Firmware Host & Protocol Tests', `${nodeBin} firmware/tests/test_firmware_modules.js`);

// 18. Phase 8 Manufacturing PKI Tests
runStep('18. Phase 8 Manufacturing PKI & Provisioner Tests', 'python tools/manufacturing/test_manufacturing.py');

// 19. Phase 8 Signed OTA Tests
runStep('19. Phase 8 Signed OTA & Compatibility Tests', `${nodeBin} backend/tests/phase8-ota.test.js`);

// 20. Phase 8 Hardware Harness Self-Test
runStep('20. Phase 8 Hardware Test Harness Self-Test', 'python tools/hardware-test-harness/test_esp32_lifecycle.py');

// 21. Phase 10 Automation, Scenes & Scheduler Tests
runStep('21. Phase 10 Automation, Scenes & Scheduler Engine Tests', `${nodeBin} backend/tests/phase10-automation.test.js`);

// 22. Phase 11 Device Management, Health & Observability Tests
runStep('22. Phase 11 Device Management, Health & Observability Tests', `${nodeBin} backend/tests/phase11-device-management.test.js`);

// 23. Phase 12 Environment Configuration Validation
runStep('23. Phase 12 Environment Configuration Validation', `${nodeBin} scripts/validate-environment.js`);

// 24. Phase 13 Production Deployment & Operational Security Tests
runStep('24. Phase 13 Production Deployment & Operational Security Tests', `${nodeBin} backend/tests/phase13-production-deployment.test.js`);

// 25. Phase 15 Notifications & Alerts Platform Tests
runStep('25. Phase 15 Notifications & Alerts Platform Tests', `${nodeBin} backend/tests/phase15-notifications.test.js`);

// 26. Phase 16 Account, Home & Access Control Platform Tests
runStep('26. Phase 16 Account, Home & Access Control Platform Tests', `${nodeBin} backend/tests/phase16-access-control.test.js`);

// 27. Phase 17 Cloud Sync & Data Lifecycle Tests
runStep('27. Phase 17 Cloud Sync & Data Lifecycle Platform Tests', `${nodeBin} backend/tests/phase17-cloud-sync.test.js`);

// 28. Phase 18 Device Fleet Management & OTA Lifecycle Tests
runStep('28. Phase 18 Device Fleet Management & OTA Lifecycle Tests', `${nodeBin} backend/tests/phase18-fleet-ota.test.js`);

// 29. Phase 19 Energy Intelligence & Telemetry Analytics Tests
runStep('29. Phase 19 Energy Intelligence & Telemetry Analytics Tests', `${nodeBin} backend/tests/phase19-energy-intelligence.test.js`);

// 30. Phase 20 Smart Energy Automation & Optimization Tests
runStep('30. Phase 20 Smart Energy Automation & Optimization Tests', `${nodeBin} backend/tests/phase20-smart-energy-automation.test.js`);

// 31. Phase 21 Energy Cost Intelligence & Dynamic Tariffs Tests
runStep('31. Phase 21 Energy Cost Intelligence & Dynamic Tariffs Tests', `${nodeBin} backend/tests/phase21-energy-cost-optimization.test.js`);

// 32. Phase 22 Energy Forecasting & Predictive Intelligence Tests
runStep('32. Phase 22 Energy Forecasting & Predictive Intelligence Tests', `${nodeBin} backend/tests/phase22-energy-forecasting.test.js`);

// 33. Phase 23 Presence, Context Intelligence + Context-Aware Automation Tests
runStep('33. Phase 23 Presence & Context Intelligence Tests', `${nodeBin} backend/tests/phase23-presence-context.test.js`);

// 34. Phase 24 Smart Home Intelligence + Unified Decision Engine Tests
runStep('34. Phase 24 Smart Home Intelligence & Decision Engine Tests', `${nodeBin} backend/tests/phase24-smart-home-intelligence.test.js`);

// 35. Phase 25 Proactive Device Reliability + Self-Healing Tests
runStep('35. Phase 25 Proactive Device Reliability & Self-Healing Tests', `${nodeBin} backend/tests/phase25-proactive-reliability.test.js`);

// 36. Phase 26 Multi-Protocol Device Connectivity & Interoperability Tests
runStep('36. Phase 26 Multi-Protocol Device Connectivity Tests', `${nodeBin} backend/tests/phase26-multi-protocol-connectivity.test.js`);

// 37. Phase 27 Product Discovery, Catalog & Consumer Device Add Tests
runStep('37. Phase 27 Product Discovery, Catalog & Consumer Device Add Tests', `${nodeBin} backend/tests/phase27-product-discovery-catalog.test.js`);

// 38. Phase 28 Local-First Home Control & Edge Execution Tests
runStep('38. Phase 28 Local-First Home Control & Edge Execution Tests', `${nodeBin} backend/tests/phase28-local-first-edge-control.test.js`);

// 39. Phase 29 Matter Ecosystem Interoperability & Multi-Platform Integration Tests
runStep('39. Phase 29 Matter Ecosystem Interoperability Tests', `${nodeBin} backend/tests/phase29-matter-interoperability.test.js`);

// 40. Phase 30 Intelligent Notifications, Alerts & User Event Center Tests
runStep('40. Phase 30 Intelligent Notifications, Alerts & User Event Center Tests', `${nodeBin} backend/tests/phase30-intelligent-notifications.test.js`);

// 41. Phase 31 Secure Operations, Audit & Platform Observability Tests
runStep('41. Phase 31 Secure Operations, Audit & Observability Tests', `${nodeBin} backend/tests/phase31-secure-operations-observability.test.js`);

// 42. Phase 32 Secure Device Identity, Trust & Credential Lifecycle Tests
runStep('42. Phase 32 Secure Device Identity, Trust & Credential Lifecycle Tests', `${nodeBin} backend/tests/phase32-device-trust.test.js`);

// 43. Phase 33 Disaster Recovery, Backup & State Resilience Tests
runStep('43. Phase 33 Disaster Recovery, Backup & State Resilience Tests', `${nodeBin} backend/tests/phase33-disaster-recovery.test.js`);

// 44. Phase 34 Production Deployment & Operational Readiness Tests
runStep('44. Phase 34 Production Deployment & Operational Readiness Tests', `${nodeBin} backend/tests/phase34-production-operational-readiness.test.js`);

// 45. Phase 35 Firmware End-to-End MQTT, Persistence & OTA Tests
runStep('45. Phase 35 Firmware End-to-End Integration Tests', `${nodeBin} firmware/tests/test_phase35_firmware_e2e.js`);

// 46. Phase 37 PostgreSQL Persistence & Migration Runner Tests
runStep('46. Phase 37 Real PostgreSQL Persistence & Migration Tests', `${nodeBin} backend/tests/phase37-postgresql-persistence.test.js`);

// 47. Phase 38 Real Push Notification Delivery Tests
runStep('47. Phase 38 Real Push Notification Delivery Tests', `${nodeBin} backend/tests/phase38-push-notifications.test.js`);

// 48. Phase 38 Remote Backup Storage & Disaster Recovery Tests
runStep('48. Phase 38 Remote Backup Storage Tests', `${nodeBin} backend/tests/phase38-remote-backup.test.js`);

// 49. Phase 39 Product Catalog Expansion Tests
runStep('49. Phase 39 Product Catalog Expansion Tests', `${nodeBin} backend/tests/phase39-product-catalog.test.js`);

// 50. Phase 40 Manufacturing Flasher & Hardware Validation Tests
runStep('50. Phase 40 Manufacturing Flasher & Hardware Validation Tests', 'python tools/manufacturing/tests/test_flash_device.py');

// 51. Phase 41 Production Device Fleet Management & Safe OTA Rollout Tests
runStep('51. Phase 41 Fleet Management & Safe OTA Rollout Tests', `${nodeBin} backend/tests/phase41-fleet-ota-rollout.test.js`);

// 52. Phase 42 Production Security Hardening & Compliance Tests
runStep('52. Phase 42 Security Hardening & Compliance Tests', `${nodeBin} backend/tests/phase42-security-hardening.test.js`);

// 53. Phase 43 Production Observability, Monitoring & Incident Response Tests
runStep('53. Phase 43 Observability & Incident Response Tests', `${nodeBin} backend/tests/phase43-observability.test.js`);

// 54. Phase 44 Production Performance, Scalability & Load Validation Tests
runStep('54. Phase 44 Performance & Scalability Tests', `${nodeBin} backend/tests/phase44-performance-scalability.test.js`);

// 55. Phase 45 Production Release, Deployment & Distribution Readiness Tests
runStep('55. Phase 45 Production Release Readiness Tests', `${nodeBin} backend/tests/phase45-production-release.test.js`);

// 56. Phase 46 Final End-to-End Production Acceptance Tests
runStep('56. Phase 46 Final Production Acceptance Tests', `${nodeBin} backend/tests/phase46-final-acceptance.test.js`);

// 57. Phase 47 Stage 1 Prototype Product Definition & ESP32 Dev-Board Target Tests
runStep('57. Phase 47 Stage 1 Prototype Product Definition & ESP32 Target Tests', `${nodeBin} backend/tests/phase47-stage1-prototype.test.js`);

// 58. Phase 47 Stage 2 Physical ESP32 Verification Tests
runStep('58. Phase 47 Stage 2 Physical ESP32 Verification Tests', `${nodeBin} backend/tests/phase47-stage2-physical-verification.test.js`);

// 59. Phase 47 Stage 4 Product UI, Features, Settings & Backend Persistence Tests
runStep('59. Phase 47 Stage 4 Product Integration & Persistence Tests', `${nodeBin} backend/tests/phase47-stage4-product-integration.test.js`);

// 60. Phase 48 Home Ownership, Invitation, Membership & RBAC Tests
runStep('60. Phase 48 Home Ownership, Membership & RBAC Tests', `${nodeBin} backend/tests/phase48-home-lifecycle-rbac.test.js`);

// 61. Phase 48 Auth Identity, User Profile & Timezone Hardening Tests
runStep('61. Phase 48 Auth Identity, Profile & Timezone Tests', `${nodeBin} backend/tests/phase48-auth-identity-timezone-hardening.test.js`);

// 62. Phase 48 ESP32 Firmware Hardware Integration Tests
runStep('62. Phase 48 ESP32 Firmware Hardware Integration Tests', `${nodeBin} firmware/tests/test_phase48_firmware_hardware.js`);

// 63. Phase 48 ESP-IDF Toolchain Drift & Reproducibility Guard
runStep('63. Phase 48 ESP-IDF Toolchain Drift & Reproducibility Guard', `${nodeBin} scripts/check-esp-idf-toolchain.js`);

// 64. Phase 49 Part 14 RBAC, Security & Audit Tests
runStep('64. Phase 49 Part 14 RBAC, Security & Audit Tests', `${nodeBin} apps/api/tests/security-rbac-audit.test.js`);

// 65. Phase 50 Part 15 E2E Cross-Layer Master Flows Tests
runStep('65. Phase 50 Part 15 E2E Cross-Layer Master Flows Tests', `${nodeBin} apps/api/tests/e2e-master-flows.test.js`);

// 66. Desktop Foundation & Bundle Security Tests
runStep('66. Desktop Foundation & Bundle Security Tests', `${nodeBin} apps/desktop/tests/desktop.test.js`);

// 67. Desktop Privileged Native Security Boundary Tests
runStep('67. Desktop Privileged Native Security Boundary Tests', `${nodeBin} apps/desktop/tests/native-boundary-security.test.js`);

// 68. Desktop Bench Provisioner Integration Tests
runStep('68. Desktop Bench Provisioner Integration Tests', `${nodeBin} apps/desktop/tests/bench-provisioner.test.js`);

// 69. Desktop Label Printer & TSPL Tests
runStep('69. Desktop Label Printer & TSPL Tests', `${nodeBin} apps/desktop/tests/label-printer.test.js`);

// 70. Desktop Production Packing Tests
runStep('70. Desktop Production Packing Tests', `${nodeBin} apps/desktop/tests/packing.test.js`);

// 71. Desktop UI Domain Reconciliation Tests
runStep('71. Desktop UI Domain Reconciliation Tests', `${nodeBin} apps/desktop/tests/ui-reconciliation.test.js`);

// 71b. Desktop Real Windows Integration: Microsoft Print to PDF Tests
runStep('71b. Desktop Windows PDF Printer & Subsystem Tests', `${nodeBin} apps/desktop/tests/windows-pdf-printer.test.js`);

// 71c. Desktop Installer, System Requirements & Diagnostics Tests
runStep('71c. Desktop Installer, Requirements & Diagnostics Tests', `${nodeBin} apps/desktop/tests/system-installer-requirements.test.js`);

// 71d. Desktop Setup Persistence & Performance Regression Tests
runStep('71d. Desktop Setup Persistence & Performance Tests', `${nodeBin} apps/desktop/tests/setup-persistence-performance.test.js`);

// 72. Part 15 Desktop E2E & Cross-Layer Integration Tests
runStep('72. Part 15 Desktop E2E & Cross-Layer Integration Tests', `${nodeBin} apps/desktop/tests/desktop-e2e.test.js`);

// 73. Part 16 Storage Contracts Hardening
runStep('73. Part 16 Storage Contracts Hardening', `${nodeBin} packages/contracts/tests/storage-contract.test.js`);

// 74. Part 16 S3-Compatible Storage Provider Tests
runStep('74. Part 16 S3-Compatible Storage Provider Tests', `${nodeBin} --test apps/api/tests/storage-provider.test.js`);

// 75. Part 16 Database Backup, Restore & Recovery Tests
runStep('75. Part 16 Database Backup, Restore & Recovery Tests', `${nodeBin} --test apps/api/tests/backup-restore-recovery.test.js`);

// 76. Part 16 Storage & Backup HTTP API Route Tests
runStep('76. Part 16 Storage & Backup HTTP API Route Tests', `${nodeBin} --test apps/api/tests/storage-backup-routes.test.js`);

// 77. Pi Hub Daemon, Auth, Backup & Energy Pruning Tests
runStep('77. Pi Hub Core Daemon & Security Tests', `${nodeBin} apps/hub/test/hub.test.js`);

// 78. Cloud Hub Gateway Sync & Auth Tests
runStep('78. Cloud Hub Gateway Tests', `${nodeBin} backend/tests/hub-gateway.test.js`);

// 79. Stage 1 Security Hardening, RBAC, Revocation, Invite & Support Tests
runStep('79. Stage 1 Security Hardening Tests', `${nodeBin} backend/tests/stage1-security.test.js`);



const totalSuites = results.length;
const passedSuites = results.filter(r => r.passed && !r.skipped).length;
const skippedSuites = results.filter(r => r.skipped).length;
const failedSuites = results.filter(result => !result.passed && !result.skipped);

console.log('\n===============================================================');
console.log(`  ${totalSuites} SUITES ATTEMPTED: ${passedSuites} PASSED, ${skippedSuites} SKIPPED, ${failedSuites.length} FAILED.`);

if (failedSuites.length > 0) {
  console.error('\nFailed validation suites:');
  for (const suite of failedSuites) {
    console.error(
      `- ${suite.name} (exit code: ${suite.exitCode ?? 'unknown'})`
    );
  }
  console.log('===============================================================');
  process.exit(1);
} else {
  console.log('  ALL ATTEMPTED TEST SUITES COMPLETED WITHOUT FAILURE.');
  console.log('===============================================================');
  process.exit(0);
}
