# Dashboard environments

The two WebP files are original AI-generated still artwork made for Cipher AI with OpenAI image generation. No third-party stock footage or music is bundled. The Halloween scene uses the ghost region of subjects.webp with screen blending. Christmas uses an original Canvas illustration with articulated reindeer, reins and a sleigh. Diwali uses two small lamps drawn relative to the composer. Surface collisions use the measured field bounds and corner radius in CSS pixels. Rain, snow and organic particles use bounded deposits. Cloud, fog and pigment use cached density textures. aurora.webp supplies the mountain horizon and long-exposure sky beneath the procedural light curtain. This is an artistic night scene, never an aurora forecast.

The Indian flag and Chakra are drawn on a 900 by 600 canvas and projected in strips. See the [Flag Code of India](https://mha.gov.in/files/national_flag_emblem_anthem_documents/flagcode2002_20072023.pdf). The two Indian seasonal presets use the [IMD monsoon periods](https://mausam.imd.gov.in/imd_latest/contents/met_monograph.pdf). The southeastern preset is optional because device time zones cannot identify a visitor's state.

## Operation

Settings are browser-local. Only the dashboard renders scenes. Automatic mode follows the regional calendar with a late-night aurora window in winter or without a seasonal preset. Local weather is opt-in and needs a secure browser context. Location denial or expired data leaves a neutral sky outside major events. The calendar runs in the background. Apply saves a personal scene in session storage until sign-out or Use live schedule. Cancel, Escape and the 60-second preview timeout restore the prior scene. The composer visibility button temporarily hides effects. Event greetings appear in the new-chat heading only. Weather effects appear first in the gallery as personal simulations. Calendar test dates are development-only.

The browser rounds coordinates to tenths of a degree before an authenticated POST to /api/chat/weather. Never log request bodies or upstream query strings. Coordinates are not stored in preferences or MongoDB. Each server worker caches up to 512 weather cells in memory. Refresh is every 30 minutes, with 15-minute retries on failure. Observations expire after one hour. Data comes from [Open-Meteo](https://open-meteo.com/en/docs) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). WMO codes are translated into scene categories. Configure OPEN_METEO_KEY on the backend for the customer API. Check [provider terms](https://open-meteo.com/en/pricing) before public deployment.

## Calendar maintenance

Update observed in components/atmosphere/calendar.js with month times 100 plus day. Missing years skip movable events. Check local announcements for Eid. Indian holiday sources are listed beside the data. Lunar New Year and Western Easter Sunday use the Hong Kong [2026](https://www.info.gov.hk/gia/general/202505/16/P2025051300353.htm) and [2027](https://www.info.gov.hk/gia/general/202605/15/P2026051400300.htm) holiday lists. Easter is opt-in.

## Weather rendering

The dashboard uses Canvas 2D. Sky color is a display-oriented single-scattering approximation with wavelength-dependent extinction, a molecular phase term and a forward aerosol lobe. The terrain, moon, clouds and individual discharges are illustrations. The cloud banks use moving density layers and approximate direction-dependent shadows, without a 3D volume solver.

Live solar projection follows the [NOAA fractional-year equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) using UTC and coarse longitude. Provider sunrise and sunset instants take precedence over estimated crossings. Local dates for festivals follow the selected calendar zone. Preview sunrise and sunset compress movement into one minute. Their simulated clock is independent of local weather.

The weather presets in calendar.js specify nominal count and speed in CSS pixels per second. physics.js controls these additional scales.

- Rain drag is an inverse-second relaxation rate. Wind and gust are horizontal speeds. Gravity accelerates splash particles. Exposure is the base streak length in seconds of travel and sprayLife bounds secondary drops.
- Air coefficients scale optical thickness. Drift is a fraction of the layer span per second. Sky horizon and disc radius are relative to viewport dimensions. Haze controls forward scattering, and opticalDepth scales extinction.
- Storm interval plus jitter determines spacing in seconds. Decay shapes the return stroke and echo sets the follow-up delay. A locally valid submission triggers lightning immediately, even if the network later fails. Regeneration skips this cue. Cooldown spaces the next ambient strike after a send. Reduced motion suppresses discharges. Sound defaults off. Simulated distance in metres divided by soundSpeed in metres per second schedules synthesized thunder.
- transitionMs controls crossfades. All builds offer weather previews under Appearance & Atmosphere. Cancel restores the previous selection.
