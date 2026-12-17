# GPS dashboard

Route: `/gps-dashboard`. The menu uses `gpsDashboard.read`.
Fleet overview and vehicle tracking share the Finder vehicle list and latest
location request. Cards count unique vehicles, valid locations, missing locations,
and vehicles with speed above zero at their latest reported valid location.
Records may be old; moving counts are not a guarantee of current movement.
Failed location requests show unknown counts, not zero or offline counts.
The dashboard no longer requests the transport GPS report API.

GPS requests use the active backend URL in `src/services/ServiceBase.js`,
shared with the accounts services:

- `GET /api/v2/finder/vehicles`
- `POST /api/v2/finder/vehicles/location` with `asset_ids`
- `POST /api/v2/finder/vehicles/data` with `asset_id`, `start_time`, `end_time`

Change the active URL in `ServiceBase.js` to switch the backend, then restart
Vite locally or rebuild for production.

Google Maps and its features are documented in `docs/gps-google-maps.md`.
Production setup and guarded build commands are in `docs/deployment.md`.

Requests read the current login token from local storage and send it to Laravel
as `Authorization: Bearer ...`. Laravel must accept the accounts login token,
authorize GPS access, and allow the accounts frontend origin through CORS.
Keep `FINDER_API_TOKEN` in the Laravel environment; it is no longer read by this
frontend. No production Finder proxy is required in the frontend hosting.

The chicks-hatch report uses the preserved `LeafletVehicleTrackingMap` component.
Its route map uses standard OpenStreetMap raster tiles with OpenStreetMap attribution.
