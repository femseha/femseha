# FemSeha — local city-page quality and site-network update (2026-12-16)

## Scope
This change is staged on the existing draft PR branch only. It does not publish to production.

## Cross-site discovery
- Added /our-sites as a transparent directory for SehaHer, SaudiErSaa, Cytotecom, and TaxiPortEU.
- Added a footer navigation link to the directory and a contextual link from cluster pages.
- Removed the previous conditional site-link block that surfaced TaxiPortEU only on legacy order/delivery paths.
- The directory describes each domain according to its current public content and makes no claim that the sites are one legal or clinical entity.
- Cross-domain links are placed in a dedicated directory, not inserted indiscriminately into every article paragraph.

## City-page audit
The previous 19 city routes were generated from one shared template with neighbourhood lists and generic warnings. The lists did not establish local care availability or unique local facts.

### Independent city pages retained and rewritten
- Riyadh: three published health clusters; the page distinguishes their separate published figures.
- Jeddah: two published health clusters; the page distinguishes their separate published figures.
- Makkah: Makkah Health Cluster.
- Madinah: Al-Madinah Health Cluster.
- Dammam: Eastern Health Cluster, with regional-scope caveat.
- Taif: Al-Taif Health Cluster.
- Tabuk: Tabuk Health Cluster.
- Abha: Aseer Health Cluster, with regional-scope caveat.
- Jazan: Jazan Health Cluster.
- Buraydah: Al-Qassim Health Cluster.
- Al-Ahsa: Al-Ahsa Health Cluster (kept separate from Eastern Health Cluster).
- Hail: Hail Health Cluster.
- Najran: Najran Health Cluster.
- Al-Baha: Al-Baha Health Cluster.
- Sakaka: Al-Jouf Health Cluster.
- Arar: Northern Borders Health Cluster.

Each retained city page now includes its own local cluster reference, published network figures, a distinct local question and answer, and a verified path to the Ministry of Health interactive facility map. Published cluster figures are explicitly labelled as regional/cluster-level, not city-level counts or proof of a particular service at a specific facility.

### Consolidated pages
- Khobar and Qatif -> /cytotec-eastern-region, based on the Eastern Health Cluster as the verified shared regional reference.
- Khamis Mushait -> /cytotec-aseer-region, based on the Aseer Health Cluster as the verified shared regional reference.

The three old paths receive 301 redirects. Their pages are not left as near-duplicate city doorway pages.

## Editorial and safety rules
- City pages focus on verified healthcare access and medical information, not transactional acquisition or drug availability.
- No pharmacy stock, price, delivery, or local service claims are made.
- No neighbourhood lists are presented as evidence of local service coverage.
- New city pages are not expanded to a fixed word count; useful local facts and verified sources take priority over padding.

## Sources used
- Health Holding Company — Health Clusters List: https://www.health.sa/en/clusters/list
- Ministry of Health — Interactive Health Facilities Map: https://www.moh.gov.sa/eservices/interactive-maps/pages/default.aspx
- SFDA — Individual services: https://sfda.gov.sa/ar/individual

## Protected scope
- No images or image paths were edited.
- No WhatsApp numbers, WhatsApp links, or contact controls were edited.
- No existing retained city URL was changed.
- The three consolidations are implemented as 301 redirects to regional guides.
- Production remains untouched; review and approval are required before merge.