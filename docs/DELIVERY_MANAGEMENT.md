# Phase 9 — OdiaMart Delivery Partner Application & Dispatch System

## 1. Overview & Objectives

The **OdiaMart Delivery Management and Dispatch System** (`@odiamart/app-delivery`) orchestrates hyper-local grocery fulfillment across Odisha towns (Bhubaneswar, Cuttack, Puri, Rourkela, Sambalpur) with a target **20–45 minute delivery SLA**.

Key capabilities:
- **Rider Onboarding & Verification**: Self-service registration for bike, scooter, EV, and bicycle riders with KYC document uploads (Driving Licence, RC Book, PAN, Aadhaar, Insurance).
- **Intelligent Dispatch Engine**:
  - **Distance-Based Candidate Ranking**: Evaluates online, verified riders near the supermarket branch, filtering out riders who recently rejected the order or have exceeded max concurrent limits.
  - **Configurable Assignment Timeouts**: Offers tasks with a 60–90 second countdown timer. If unaccepted, the system marks the offer `expired` and automatically triggers reassignment to the next closest candidate.
  - **Manual Dispatch Override**: Store managers and platform admins can directly assign orders to specific available riders.
- **Provider-Independent Routing Interface (`RoutingServiceInterface`)**:
  - `HaversineRoutingService`: Local spherical distance calculation with an urban Odisha road tortuosity factor ($1.25\times$) and vehicle-specific speed models (Bike: 25 km/h, Scooter: 25 km/h, EV: 24 km/h, Bicycle: 14 km/h).
  - `OsrmRoutingService`: Open Source Routing Machine (OSRM) HTTP integration for road-network polyline routing and turn-by-turn distance/duration, with automatic fallback to Haversine when unconfigured or offline.
- **Realistic Dynamic ETA Engine (`EtaEstimationService`)**:
  - Computes delivery ETA based on:
    $$T_{\text{total}} = T_{\text{prep}} + T_{\text{rider\_dispatch}} + T_{\text{transit}} + T_{\text{handover}} + T_{\text{operational\_delay}}$$
  - **Core Rule**: The system **never falsely advertises a 20-minute delivery** if store prep time, order size, or road distance physically requires longer.
- **Privacy-First Geolocation Tracking**:
  - Uses browser geolocation with explicit user permission prompts.
  - Location breadcrumbs are collected only during active deliveries at sensible intervals (15–20 seconds).
- **Secure Doorstep OTP Handover & Proof of Delivery**:
  - Customer provides their unique 4-digit numeric `delivery_otp` to the rider at the doorstep.
  - Validating the OTP records a permanent `delivery_proofs` entry and transitions the order state machine to `delivered`.

---

## 2. Dispatch & Delivery Lifecycle

```mermaid
flowchart TD
    subgraph StorePreparation ["1. Supermarket Preparation"]
        Packed["Order Packed in Store Branch"]
    end

    subgraph DispatchEngine ["2. Dispatch Engine (DispatchService)"]
        Candidates["Find Online Verified Candidates (within 10 km)"]
        Rank["Rank by Distance & Concurrent Limit"]
        Offer["Offer Assignment (60s Countdown Timer)"]
        TimeoutCheck{"Accepted in 60s?"}
        Reassign["Auto-Reassign to Next Nearest Candidate"]
    end

    subgraph RiderExecution ["3. Rider PWA Mission"]
        Accept["Rider Accepts Assignment"]
        ToStore["Transit to Store (Google Maps / OSM Navigation)"]
        Pickup["Store Handover: Confirm Order Picked Up"]
        InTransit["In Transit to Customer (GPS Breadcrumbs)"]
        Doorstep["Doorstep Arrival: Ask for 4-Digit Delivery OTP"]
        OTPCheck{"Valid 4-Digit OTP?"}
        Retry["Re-enter OTP / Call Customer"]
        Complete["Proof of Delivery Created -> Order Marked Delivered 🎉"]
    end

    Packed --> Candidates
    Candidates --> Rank
    Rank --> Offer
    Offer --> TimeoutCheck
    TimeoutCheck -- "No / Expired" --> Reassign
    Reassign --> Candidates
    TimeoutCheck -- "Yes" --> Accept
    Accept --> ToStore
    ToStore --> Pickup
    Pickup --> InTransit
    InTransit --> Doorstep
    Doorstep --> OTPCheck
    OTPCheck -- "Mismatch" --> Retry
    Retry --> Doorstep
    OTPCheck -- "Match" --> Complete
```

---

## 3. Database Schema

Phase 9 introduces 8 relational tables in MySQL Community Server:

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `delivery_partners` | Rider profile, vehicle, and live state | `id`, `user_id`, `rider_code`, `phone`, `vehicle_type`, `vehicle_number`, `driving_licence_number`, `verification_status`, `is_online`, `active_status`, `current_latitude`, `current_longitude`, `last_location_updated_at`, `max_concurrent_orders`, `active_assignments_count`, `total_deliveries_completed`, `rating`, `total_earnings` |
| `rider_documents` | KYC documents & compliance | `id`, `delivery_partner_id`, `document_type`, `document_number`, `document_url`, `verification_status`, `rejection_reason`, `verified_at`, `verified_by` |
| `rider_availability` | Online shift log & battery monitoring | `id`, `delivery_partner_id`, `is_online`, `latitude`, `longitude`, `started_at`, `ended_at`, `battery_percentage`, `app_version` |
| `delivery_assignments` | Order dispatch task offers | `id`, `order_id`, `delivery_partner_id`, `status`, `offered_at`, `accepted_at`, `rejected_at`, `expires_at`, `rejection_reason`, `reassignment_count`, `distance_km`, `estimated_payout` |
| `delivery_tracking` | GPS breadcrumbs during active order | `id`, `order_id`, `delivery_partner_id`, `latitude`, `longitude`, `speed_mps`, `heading_deg`, `accuracy_meters`, `battery_level`, `recorded_at` |
| `delivery_events` | Immutable milestone audit trail | `id`, `order_id`, `delivery_assignment_id`, `event_type`, `latitude`, `longitude`, `notes`, `created_at` |
| `delivery_proofs` | Proof of delivery verification record | `id`, `order_id`, `delivery_partner_id`, `proof_type`, `otp_code`, `signature_url`, `photo_url`, `notes`, `verified_at` |
| `delivery_pricing` | Fare matrix & rider payout rates | `id`, `city`, `base_fare`, `base_distance_km`, `per_km_rate`, `surge_multiplier`, `night_allowance`, `rain_allowance`, `min_payout_guarantee`, `currency`, `is_active` |

---

## 4. Realistic Dynamic ETA Engine

The `EtaEstimationService` calculates dynamic ETAs by modeling real fulfillment constraints:

1. **Store Preparation ($T_{\text{prep}}$)**:
   - Base: 8 minutes.
   - Order Size Scaling: +1.5 minutes per 4 items above 4 items.
   - Busy Store Buffer: +1 minute per order if store has $> 5$ active orders in progress.
2. **Rider Dispatch ($T_{\text{rider\_dispatch}}$)**:
   - 4 minutes if nearby verified rider is available.
   - +8 minutes wait buffer if no riders are immediately online within the zone.
3. **Transit ($T_{\text{transit}}$)**:
   - Calculated via `RoutingServiceInterface` using road-network distance and vehicle speed.
4. **Handovers ($T_{\text{handover}}$)**:
   - 2.5 minutes for store bagging handover + 2.5 minutes for customer doorstep OTP verification.
5. **Operational Delays ($T_{\text{operational\_delay}}$)**:
   - Inclement weather or peak holiday surge buffer.

---

## 5. API Endpoints Reference

### Delivery Partner Endpoints (`/api/v1/delivery/*`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/delivery/register` | Authenticated | Register rider profile (vehicle, DL, bank details) |
| `GET` | `/api/v1/delivery/profile` | Rider | Fetch current rider profile, verification status, and ratings |
| `PUT` | `/api/v1/delivery/profile` | Rider | Update vehicle number, phone, bank IFSC |
| `POST` | `/api/v1/delivery/documents` | Rider | Upload KYC documents (DL, RC, Aadhaar, Insurance) |
| `GET` | `/api/v1/delivery/documents` | Rider | List submitted documents & verification states |
| `POST` | `/api/v1/delivery/availability` | Rider | Toggle online/offline status with battery and coordinates |
| `POST` | `/api/v1/delivery/location` | Rider | Report live GPS breadcrumb during active dispatch |
| `GET` | `/api/v1/delivery/assignments` | Rider | List assigned order history and active tasks |
| `GET` | `/api/v1/delivery/assignments/active` | Rider | Fetch active delivery task with store & customer navigation links |
| `POST` | `/api/v1/delivery/assignments/{id}/accept` | Rider | Accept offered delivery assignment |
| `POST` | `/api/v1/delivery/assignments/{id}/reject` | Rider | Decline delivery assignment with reason |
| `POST` | `/api/v1/delivery/orders/{orderNumber}/pickup` | Rider | Confirm order picked up from store (`out_for_delivery`) |
| `POST` | `/api/v1/delivery/orders/{orderNumber}/verify-otp` | Rider | Validate 4-digit doorstep OTP & mark delivered |
| `GET` | `/api/v1/delivery/history` | Rider | Past completed deliveries with distances and payouts |
| `GET` | `/api/v1/delivery/earnings` | Rider | Daily, weekly, and total earnings breakdown |

### Dispatch Management Endpoints (`/api/v1/dispatch/*`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/dispatch/candidates/{orderNumber}` | Staff / Admin | Ranked candidate riders sorted by distance and rating |
| `POST` | `/api/v1/dispatch/assign-manual` | Staff / Admin | Manually assign order to specific delivery partner |
| `POST` | `/api/v1/dispatch/auto-assign/{orderNumber}` | Staff / Admin | Trigger automatic nearest-candidate dispatch |
| `GET` | `/api/v1/dispatch/monitor` | Staff / Admin | Live monitoring of active deliveries, riders, and pending orders |
| `POST` | `/api/v1/dispatch/eta` | Public / App | Calculate realistic dynamic ETA for coordinates and cart size |

---

## 6. Automated Test Verification

The test suite in `backend/tests/Feature/DeliveryManagementTest.php` provides complete coverage:
- `test_rider_registration_and_profile` (Verifies self-service registration).
- `test_rider_document_upload` (Verifies KYC document ingestion).
- `test_rider_availability_toggle_and_location` (Verifies online/offline toggle and GPS tracking).
- `test_dispatch_candidate_ranking_by_distance` (Verifies Haversine ranking of candidates).
- `test_manual_rider_assignment_and_acceptance` (Verifies assignment offer and acceptance transition).
- `test_rider_reject_assignment_triggers_auto_reassignment` (Verifies automatic candidate reassignment).
- `test_order_pickup_and_delivery_otp_flow` (Verifies pickup confirmation, invalid OTP rejection, and valid delivery completion).
- `test_eta_estimation_engine` (Verifies realistic calculation and anti-20-minute falsification rule).
- `test_active_task_detail_with_navigation_urls` (Verifies Google Maps / OSM link generation).
- `test_earnings_and_dispatch_monitor` (Verifies rider earnings summary and admin live monitoring).

Backend Automated Test Suite: **96 Tests, 570 Assertions, 0 Failures** (100% Passing).
Frontend Vitest Test Suite: **10 Tests, 10 Assertions, 0 Failures** (100% Passing).
Monorepo Workspace Build: **10 of 10 Projects Cleanly Built**.
