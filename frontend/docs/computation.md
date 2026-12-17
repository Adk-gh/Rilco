# Computation Guide

This document explains the key calculations used throughout the RILCO timesheet and DTR system.

***

## Night Differential (Night Diff)

**File:** `frontend/src/services/admin.timesheet.service.ts:calculateNightHours()`

**Purpose:** Compute hours worked between 22:00 (10 PM) and 06:00 (6 AM), per [Philippine Labor Code Art. 86](https://www.officialgazette.gov.ph/1989/06/18/eo-292/). Employees receive a **10% pay premium** on the hourly rate for these hours.

**Algorithm (interval-intersection):**

1. Walk every night window \[22:00 today → 06:00 next morning) that the shift could overlap.
2. For each window, intersect the worked interval \[time-in, time-out) with the night window.
3. Sum all overlap durations (in minutes).
4. Deduct only the part of the unpaid break that falls inside night windows (so a daytime lunch never eats into night-diff hours).
5. Result in **hours**, rounded to 2 decimals via `round2()`.

**Why the old version showed** **`10`** **for everyone:**

The old function compared *clock-hours-of-day* (`getHours()`) instead of absolute timestamps. A midnight punch-out (`00:00`) was misread as hour 0, and its `toutHour <= 6` branch was dead code inside `toutHour > 22`. For any punch pair that spanned midnight (e.g., TIME IN on Day 1, TIME OUT on Day 2), the multi-day branch credited a flat **8 hours per night + 2 hours for the first evening** = exactly **10**, regardless of actual worked time. The new function fixes this by using absolute `tinMs`/`toutMs` and intersecting each calendar-day segment with the real 22:00→06:00 window.

**Signature:**

```TypeScript
calculateNightHours(tinDate: Date, toutDate: Date, breakOut: Date | null, breakIn: Date | null): number
```

**Parameters:**

* `tinDate` — TIME IN Date
* `toutDate` — TIME OUT Date
* `breakOut` — BREAK OUT Date (null if not present)
* `breakIn` — BREAK IN Date (null if not present)

**Returns:** Night-differential hours (0+). Only break minutes inside a \[22:00, 06:00) window are deducted.

***

## Standard Hours & Overtime

**File:** `frontend/src/services/admin.timesheet.service.ts:185-186`

* `STANDARD_HOURS = 8` (per shift, per Philippine DOLE norms)
* `overtime = Math.max(0, worked - STANDARD_HOURS)` — hours beyond 8 in a day
* `hours = worked - overtime` — regular (non-overtime) hours

**Week aggregation:**

* `regularHours = round2(days.reduce((s, d) => s + d.hours, 0))`
* `overtimeHours = round2(days.reduce((s, d) => s + d.overtime, 0))`
* `totalHours = round2(regularHours + overtimeHours)`

***

## Geofence / Within-Site Check

**File:** `backend/src/controllers/dtr.controller.js:haversineDistance()`

**Haversine formula** — Earth radius 6,371,000m:

```
d = 2 * R * asin(sqrt(sin²(Δlat/2) + cos(lat1)·cos(lat2)·sin²(Δlng/2)))
```

**Within-site check:**

```JavaScript
withinSite: nearest.distance <= nearest.radius
```

* `nearest.radius` comes from the `sites` table (`radius_m` column; defaults to 200m if no sites found).
* `within_site` boolean on each `dtr_punches` row is set from this check at punch-creation time.

***

## Punch Timestamps

| Field         | Source                         | Format                                               |
| ------------- | ------------------------------ | ---------------------------------------------------- |
| `punched_at`  | Server at INSERT               | `TIMESTAMPTZ` (UTC), e.g. `2026-12-15T14:30:00.000Z` |
| `client_time` | Client-reported (audit)        | `TIMESTAMPTZ`, may differ from `punched_at`          |
| `work_date`   | Derived from `punched_at` date | `YYYY-MM-DD` (local date of the shift)               |

The admin timesheet groups punches by `work_date` (YYYY-MM-DD) from the `dtr_punches` table.

***

## Daily Hours from Punch Data

```TypeScript
// frontend/src/services/admin.timesheet.service.ts:176
let worked = hoursBetween(tin.punched_at, tout.punched_at);
// hoursBetween = (toutMs - tinMs) / 3_600_000  → milliseconds → hours
```

Break duration (if both BREAK OUT and BREAK IN exist):

```TypeScript
let breakDuration = hoursBetween(bout.punched_at, bin.punched_at);
worked = Math.max(0, worked - breakDuration);
```

***

## Weekly Aggregation (EmployeeWeek)

**File:** `frontend/src/services/admin.timesheet.service.ts:405-428`

Each employee's week row contains:

| Field           | Computation                                           |
| --------------- | ----------------------------------------------------- |
| `regularHours`  | `round2(Σ day.hours)`                                 |
| `overtimeHours` | `round2(Σ day.overtime)`                              |
| `nightHours`    | `round2(Σ day.nightHours)`                            |
| `totalHours`    | `round2(regularHours + overtimeHours)`                |
| `daysPresent`   | `days.filter(d => d.timeIn).length`                   |
| `daysLate`      | `days.filter(d => d.late).length`                     |
| `status`        | Logic chain: flagged → pending → complete → No Record |

All daily values (`hours`, `overtime`, `nightHours`) come from `buildDay()`, which calls `calculateNightHours()` per shift.

***

## CSV Export (weekToCsv)

**File:** `frontend/src/services/admin.timesheet.service.ts:453+`

Column order in the payroll export:

```
Employee ID, Name, Department, Date, Day, Regular, OT, Night Diff, Total
```

* `'Night Diff'` header added after `'Overtime'` (line 460)
* Data cell: `d.nightHours.toFixed(2)` (line 480)

***

## Attendance Summary (frontend)

**File:** `frontend/src/components/dashboard/AttendanceSummary.tsx`

* `presentPercent = (present / total) * 100`
* Rate bar: `width: ${presentPercent}%`
* Shows: present, absent, late, onLeave counts + attendance rate %

