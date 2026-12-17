Report tracking reuses Finder vehicle, latest position and history endpoints.
Registration suffixes (e.g. 12-6406) must match uniquely. History covers midnight
in Asia/Dhaka through the request time, converted to UTC for Finder.

The route modal uses OpenFreeMap's Liberty vector map style, based on
OpenMapTiles/OpenStreetMap, so roads, buildings and mapped points of interest
appear together with the vehicle route. Map labels prefer a Bangla name when the
source has one. The provider requires attribution, which the map displays.
Available businesses and labels depend on OpenStreetMap coverage and can be
less complete than Google Maps in some places. Detailed map loading falls back
to the regular OpenStreetMap tiles if WebGL or the map provider is unavailable.

Finder latest-location responses contain coordinates, not place names. By default,
GPS points are matched against bundled Bangladesh administrative boundaries and
the containing upazila/thana name is displayed in Bangla. District metadata is
omitted because source name matching can assign the wrong district to duplicate
upazila names. This works without an API key and is explicitly labelled as an area,
not a street address. Data attribution is in public/data/vehicle-areas/README.md.

For more detailed Bangla place names configure VEHICLE_GEOCODING_URL in .env.local to a private/commercial
Nominatim-compatible service base URL, optionally VEHICLE_GEOCODING_TOKEN for
Bearer authentication, then restart Vite. The reverse endpoint must support
accept-language=bn and return JSON with display_name. Name coverage depends on
the provider; unavailable Bangla names fall back to the bundled administrative boundaries. The browser caches up to 200 coordinate lookups for the session.

Production hosting must implement /vehicle-geocoding/reverse with the same
server-side configuration, alongside the existing Finder proxy routes. Configure
provider-required attribution when selecting the service. Do not use the public
nominatim.openstreetmap.org service for fleet tracking.
