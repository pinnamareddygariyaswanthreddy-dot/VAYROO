# VAYRO source audit and patch notes

Audit target: `VAYRO-Complete-Source.zip` (source tree as uploaded)

## Issues found and changes made

1. **Concurrent overlapping reservations (high).** The old flow checked for overlaps and then inserted a booking. Two concurrent requests could both pass the check. Added `booking_days`, with one row per vehicle/date and a database-level unique key on `(vehicle_id, reserved_date)`. Booking creation now inserts the booking and all date slots in one transaction; a unique-key collision becomes a `CONFLICT`. Cancellation changes status and releases the slots in one transaction. Migration `0001_booking_days.sql` backfills existing confirmed bookings.
2. **Reservation enumeration / personal-data exposure (high).** Lookup previously accepted email alone and returned full booking rows, including contact details and private notes. Lookup now requires both email and reservation reference, returns only fields needed by the Garage screen, and preserves compatibility with existing six-character references.
3. **Reference leakage in public availability (medium).** Public vehicle detail returned reservation reference codes alongside occupied dates. References are no longer included in availability ranges.
4. **Guessable reservation references (medium).** New reservation and enquiry references now use ten cryptographically generated characters instead of six. The Garage lookup still accepts existing six-character reservation references.
5. **No abuse controls on public mutations/lookups (medium).** Added a small per-process rate limit (15 requests/minute per client and endpoint) for booking create/lookup/cancel and concierge create. This is a baseline guard, not a distributed rate limiter.
6. **Oversized API request bodies (medium).** Reduced the tRPC body cap from 50 MB to 256 KB.
7. **Unnecessary production secrets (low).** `APP_ID` and `APP_SECRET` were required at startup despite having no consumers in the source. Removed these unused requirements and simplified `.env.example`; `DATABASE_URL` remains required in production.
8. **Deployment documentation.** Updated the setup instructions to use checked-in migrations and clarified the email + reference lookup requirement. Removed the migration SQL ignore rule so the new migration can be committed.

## Required deployment step

Apply the new migration before deploying the updated application:

```bash
npm run db:migrate
```

The migration assumes existing confirmed reservations do not already overlap. If legacy data contains overlapping confirmed reservations for the same vehicle/date, resolve those records before applying the unique index/backfill.

## Remaining hardening

- The in-memory rate limiter resets on restart and is not shared across multiple instances. Use a trusted proxy plus Redis/shared rate limiting for a multi-instance public deployment.
- Email + reference is a bearer-style demonstration credential, not strong account authentication. A real service should verify email ownership (for example, an expiring one-time code) before showing or cancelling reservations.
- Validate the database provider's transaction support and run concurrency tests against the actual configured MySQL/PlanetScale service.
- Add monitoring, backups, and a tested recovery procedure before using real customer data.

## Verification status

Source edits and basic manifest checks completed. `npm ci` timed out in this environment on two attempts, so dependencies were unavailable; TypeScript checking, Vitest, production build, migration execution, and live database concurrency tests could not be completed. Do not treat this patch as production-certified until those checks pass in the deployment environment.
