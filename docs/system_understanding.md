# System Understanding: RILCO SYS

This document summarizes the architecture and functionality of the RILCO SYS DTR and Trip tracking system.

## 1. Overview
The system is a workforce management tool designed for tracking Daily Time Records (DTR) and driver trips with selfie-based verification and geolocation-based geofencing. It is built as a split-stack application:
- **Frontend**: A React/TypeScript (Vite) Single Page Application (SPA).
- **Backend**: A Node.js controller-based API, interacting with Supabase for data and file storage.

## 2. Key Modules
### A. Selfie-Verified DTR
- **Camera/Capture**: Managed via `SelfiePunchSheet.tsx`. It uses the `MediaDevices` API to capture images directly from the browser, burning metadata (date, time, GPS, site name) directly onto the image canvas before uploading.
- **Geofencing**: Computed both client-side (for UI) and server-side (for validation) using the Haversine formula, comparing user position against configured site coordinates (`sites` table).
- **Storage**: Photos are uploaded to Supabase Storage (`dtr-photos` bucket) keyed by `userId/workDate/label`.

### B. Trip Management
- **Persistence**: Trips are stored in the `driver_trips` table, distinct from `dtr_punches`.
- **Workflow**: Drivers can "Start" and "End" trips via `DriverDTRDashboardPage.tsx`. Trip status and duration are managed locally and persisted via `trip.service.ts`.
- **Identity**: Uses the `employee_id` (e.g., "EMP-001") fetched from `employee_profiles` as the primary key for association, ensuring readability across reports.

### C. Backend
- **Data Source**: Uses `supabaseAdmin` for administrative data access, bypassing some client-side row-level security constraints where necessary for cross-table lookups (e.g., site calculations).
- **Validation**: Strict validation of punch labels, geolocation accuracy, and file types (JPEG only, < 1MB).

## 3. Core Constraints & Fixes
- **Geofencing**: Enforceable via `app_settings` (server-side toggle).
- **Data Integrity**: Routes trip data to `driver_trips` and DTR data to `dtr_punches` to avoid schema constraint conflicts (specifically `dtr_punches_label_check`).
- **Resilience**: Fixed camera stream management ("retake corruption") by resetting and re-attaching streams on view state transitions and sanitizing photo strings before processing.
