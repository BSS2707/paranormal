// Provides structured, multi-part details for all Paranormal India locations:
// 1. What People Know (public knowledge)
// 2. What Paranormal Investigators Say (documented field investigations vs. scientific/environmental context)
// 3. Visitor Information & Safety Guidance
// 4. Field Facts & Coordinates

const CATEGORY_GUIDANCE = {
  'Haunted Forts': {
    visit:
      'Best visited during daylight hours. Most historic forts and citadels are managed by state archaeology departments or ASI with sunset closing times.',
    safety:
      'Wear sturdy footwear on uneven stone steps and ramparts. Avoid climbing crumbling battlements or entering restricted ruins after dark.',
    publicAngle:
      'Widely known among travellers and heritage enthusiasts for historic architecture, hilltop views, and evening folklore.',
    investigatorDefault:
      'No formal scientific confirmation of paranormal activity. Field investigators studying historic forts typically attribute eerie sensations to stone-wall wind acoustics, infrasound, and low-light visual pareidolia.',
  },
  'Haunted Beaches': {
    visit:
      'Publicly accessible coastline. Evening and early morning are popular for walks; check local tide tables before visiting.',
    safety:
      'Do not swim in unfamiliar currents or walk near slippery rocks at high tide. Stay within well-lit public stretches after sunset.',
    publicAngle:
      'Popular local coastal spot known for sea breezes, dark or mineral-rich sand, and late-night stories shared by visitors.',
    investigatorDefault:
      'No formal scientific confirmation of paranormal activity. Coastal investigators note that shifting sea winds, surf resonance, and darkness over open water frequently create auditory illusions.',
  },
  'Abandoned Villages': {
    visit:
      'Open-air heritage or rural sites are best explored in daylight with a local guide or companion.',
    safety:
      'Watch for loose masonry, thorny scrub, and wildlife in deserted structures. Respect local community boundaries.',
    publicAngle:
      'Known in regional travel lore as deserted settlements whose sudden abandonment sparked generations of oral storytelling.',
    investigatorDefault:
      'No formal scientific confirmation of paranormal activity. Investigators note that desert thermal shifts, crumbling structures, and historical migration lore shape visitor expectations.',
  },
  'Haunted Forests': {
    visit:
      'Visit only during official daylight forest-department hours and stick to marked roads or trails.',
    safety:
      'Mountain and woodland roads can develop sudden dense fog. Carry water, warm layers, and inform someone of your route.',
    publicAngle:
      'Known among trekkers and hill-station visitors for misty pine/oak trails, quiet valleys, and eerie fog-bound folklore.',
    investigatorDefault:
      'No formal scientific confirmation of paranormal activity. Investigators point to dense fog disorientation, nocturnal wildlife calls, and sensory isolation along forest trails.',
  },
  'Mysterious Buildings': {
    visit:
      'Many historic buildings are private property, active hotels, or restricted sites. Verify public entry permission before visiting.',
    safety:
      'Never trespass into closed structures or private residences. Respect heritage interiors and posted signage.',
    publicAngle:
      'Often talked about in city urban legends, colonial-era histories, and local neighbourhood word of mouth.',
    investigatorDefault:
      'No formal scientific confirmation of paranormal activity. Building investigators check for faulty wiring EMF, plumbing knocks, structural settling, and drafty corridor acoustics.',
  },
  'Historical Mystery Sites': {
    visit:
      'Check official monument, memorial, or station hours. Daylight visits offer the best visibility for photography and historical plaques.',
    safety:
      'Follow site rules, railway/road safety barriers, and heritage preservation guidelines.',
    publicAngle:
      'Recognised primarily for documented historical events, memorials, or landmarks that later acquired popular ghostlore.',
    investigatorDefault:
      'No formal scientific confirmation of paranormal activity. Researchers note that solemn memorials and wartime sites carry strong emotional weight that heightens subjective perception.',
  },
  'Paranormal Folklore Locations': {
    visit:
      'Accessible via regional roads; check local weather and seasonal conditions before planning a trip.',
    safety:
      'Travel in daylight where possible, follow local advice on road conditions, and respect cultural traditions.',
    publicAngle:
      'Famous in Indian travel culture and online folklore discussions for unexplained phenomena and regional legends.',
    investigatorDefault:
      'No formal scientific confirmation of paranormal activity. At high-altitude passes or lonely highways, investigators highlight hypoxia, fatigue, and headlight shadow illusions.',
  },
};

const SPECIFIC_PUBLIC_NOTES = {
  'bhangarh-fort': {
    whatPeopleKnow:
      'Famous across India as the country’s most talked-about "haunted fort," where an Archaeological Survey of India signboard restricts entry between sunset and sunrise.',
    whatInvestigatorsSay:
      'Investigated overnight by Gaurav Tiwari and the Indian Paranormal Society (IPS). The team publicly noted that much of the site’s dread is psychological, though they documented localized EMF spikes and EVP clips during nocturnal sweeps. Scientifically unverified.',
    investigated: true,
  },
  'kuldhara-village': {
    whatPeopleKnow:
      'Popularly known as the "ghost village of Jaisalmer," maintained today as a ticketed heritage ruin showcasing Paliwal Brahmin desert architecture.',
    whatInvestigatorsSay:
      'Investigated overnight by Gaurav Tiwari and the IPS using K-2 EMF meters and thermal sensors. Expedition logs reported sharp localized temperature drops and unexplained shadow movement, though paranormal causes remain scientifically unproven.',
    investigated: true,
  },
  'lambi-dehar-mines': {
    whatPeopleKnow:
      'Known around Mussoorie as abandoned limestone quarries surrounded by quiet mountain roads and 1990s closure stories.',
    whatInvestigatorsSay:
      'Investigated by Gaurav Tiwari and the IPS alongside television crews. The team reported EMF fluctuations and echoing acoustic anomalies inside the deserted mine buildings and shafts; environmental echo and structural decay remain key natural factors.',
    investigated: true,
  },
  'shaniwar-wada': {
    whatPeopleKnow:
      'One of Pune’s most famous Maratha-era landmarks, visited daily by tourists for its massive Dilli Darwaza gate and evening light-and-sound show.',
    whatInvestigatorsSay:
      'Reviewed by IPS investigators studying historical trauma narratives and night-time courtyard acoustics; no conclusive scientific proof of haunting has been established.',
    investigated: true,
  },
  'agrasen-ki-baoli': {
    whatPeopleKnow:
      'An iconic 108-step stone stepwell tucked right beside Connaught Place in New Delhi, famous for photography, film shoots, and echoing acoustics.',
    whatInvestigatorsSay:
      'Visited by Delhi paranormal teams and IPS researchers; investigators note that the deep stone geometry creates intense echo amplification, sudden cool microclimates at lower steps, and pigeon/bat movement.',
    investigated: true,
  },
  'mukesh-mills': {
    whatPeopleKnow:
      'A fire-scarred 19th-century textile mill complex in Colaba, Mumbai, widely used as a filming backdrop for Indian cinema.',
    whatInvestigatorsSay:
      'Investigated by Gaurav Tiwari / IPS and media crews during night sweeps, who reported localized EMF spikes and audio anomalies amid the ruined seaside structure.',
    investigated: true,
  },
  'karkardooma-court': {
    whatPeopleKnow:
      'A busy district court complex in East Delhi that gained nationwide media attention when staff reported after-hours disturbances.',
    whatInvestigatorsSay:
      'Investigated by Gaurav Tiwari and the Indian Paranormal Society after lawyers and staff reported moving files and corridor shadows; IPS documented EMF readings and studied urban-legend vs. environmental triggers.',
    investigated: true,
  },
  'feroz-shah-kotla': {
    whatPeopleKnow:
      'A 14th-century Tughlaq fort complex in New Delhi known for its Ashokan pillar and Thursday-evening djinn traditions.',
    whatInvestigatorsSay:
      'Frequently visited by Delhi paranormal researchers and cultural documentarians; investigators note the interplay of subterranean chambers, candlelight rituals, and strong cultural belief.',
    investigated: true,
  },
  'jamali-kamali-mosque': {
    whatPeopleKnow:
      'A 16th-century mosque and tomb inside Mehrauli Archaeological Park, New Delhi, admired for Mughal-era tilework and quiet gardens.',
    whatInvestigatorsSay:
      'Visited by regional Delhi paranormal teams who reported cold spots near the tomb chamber, alongside natural explanations such as shaded stone thermal lag and forest acoustics.',
    investigated: true,
  },
  'bhuli-bhatiyari': {
    whatPeopleKnow:
      'A 14th-century Tughlaq hunting lodge hidden inside the Central Ridge forest near Karol Bagh, Delhi.',
    whatInvestigatorsSay:
      'Examined by Delhi paranormal collectives; researchers point to dense ridge woodland isolation, animal activity after dusk, and crumbling stone acoustics.',
    investigated: true,
  },
  'gp-block-meerut': {
    whatPeopleKnow:
      'An abandoned double-storey colonial military compound in Meerut Cantonment, one of Uttar Pradesh’s best-known urban legends.',
    whatInvestigatorsSay:
      'Investigated by Gaurav Tiwari and the IPS to evaluate widespread reports of candlelit apparitions and separate local folklore from measurable environmental baselines.',
    investigated: true,
  },
  'national-library-kolkata': {
    whatPeopleKnow:
      'India’s largest library, housed in the historic Belvedere Estate in Alipore, Kolkata.',
    whatInvestigatorsSay:
      'Studied by Kolkata paranormal collectives and historians; researchers note that vast wooden reading halls, old HVAC drafts, and night-shift isolation contribute to reported footsteps.',
    investigated: true,
  },
  'de-monte-colony': {
    whatPeopleKnow:
      'A quiet, tree-lined residential enclave in Alwarpet, Chennai, associated with 19th-century merchant John De Monte.',
    whatInvestigatorsSay:
      'Explored by Chennai paranormal teams who documented ambient audio in the deserted houses while noting that locked-compound isolation fuels urban folklore.',
    investigated: true,
  },
  'ramoji-film-city': {
    whatPeopleKnow:
      'One of the world’s largest integrated film studio complexes in Hyderabad, visited by thousands of tourists for cinema sets and studio tours.',
    whatInvestigatorsSay:
      'Subject of multiple media and amateur paranormal investigations around older studio sets; heavy stage lighting grids and rigging acoustics are common natural explanations.',
    investigated: true,
  },
  'dumas-beach': {
    whatPeopleKnow:
      'Known locally in Surat for its dark mineral sand, bustling evening food stalls near the main promenade, and quiet stretches further down the shore.',
  },
  'dow-hill': {
    whatPeopleKnow:
      'A scenic misty forest ridge in Kurseong famous for tea-garden views, Victoria Boys’ School, and the atmospheric "Death Road" stretch.',
  },
  'jatinga-village': {
    whatPeopleKnow:
      'Famous nationwide for the seasonal post-monsoon phenomenon of disoriented birds drawn to village lights on foggy nights.',
  },
  'fernhill-palace': {
    whatPeopleKnow:
      'Known in Ooty as the former summer palace of the Maharaja of Mysore, famous for its Swiss-chalet colonial architecture and cedar forests.',
  },
  'cellular-jail': {
    whatPeopleKnow:
      'A revered National Memorial in Port Blair visited for its independence-era history, museum galleries, and evening Sound & Light show.',
  },
  'ross-island': {
    whatPeopleKnow:
      'A popular day-trip ferry destination from Port Blair where banyan tree roots have dramatically wrapped around colonial-era ruins.',
  },
};

export function getEnrichedLocationDetails(loc) {
  if (!loc) return null;

  const catGuide =
    CATEGORY_GUIDANCE[loc.category] || CATEGORY_GUIDANCE['Paranormal Folklore Locations'];
  const specific = SPECIFIC_PUBLIC_NOTES[loc.id] || {};

  const whatPeopleKnow =
    specific.whatPeopleKnow ||
    `${loc.name} in ${loc.location} (${loc.state}) is ${catGuide.publicAngle.charAt(0).toLowerCase()}${catGuide.publicAngle.slice(1)}`;

  const whatInvestigatorsSay = specific.whatInvestigatorsSay || catGuide.investigatorDefault;
  const isInvestigated = Boolean(specific.investigated);

  const facts = loc.facts || [
    `Located in ${loc.location} (${loc.state}, ${loc.region}).`,
    `Exact Coordinates: ${loc.coordinates[0].toFixed(4)}° N, ${loc.coordinates[1].toFixed(4)}° E.`,
    `Archive Classification: ${loc.category}.`,
  ];

  const rulesByCategory = {
    'Haunted Forts': [
      'Do NOT enter or stay inside fort premises after official sunset closing hours.',
      'Do NOT climb fragile walls, broken staircases, or unguarded battlements.',
      'Do NOT deface stone carvings, light fires, or leave litter inside heritage ruins.',
      'Do NOT separate from your group in dark underground chambers or narrow corridors.',
    ],
    'Haunted Beaches': [
      'Do NOT swim or wade into deep water after dusk or during high tide warnings.',
      'Do NOT walk barefoot on dark rocky stretches or unlit shoreline areas.',
      'Do NOT ignore local police, lifeguard, or coastal access barricades.',
      'Do NOT leave plastic, glass bottles, or waste on the sand.',
    ],
    'Abandoned Villages': [
      'Do NOT enter crumbling mud or stone roofs that could collapse.',
      'Do NOT disturb local shrines, boundary markers, or nearby rural residents.',
      'Do NOT visit alone after dark without informing someone of your location.',
      'Do NOT remove stones, pottery, or artefacts from protected heritage ruins.',
    ],
    'Haunted Forests': [
      'Do NOT stray off marked roads or forest trails when fog reduces visibility.',
      'Do NOT trespass into closed school campuses, private tea estates, or restricted forest zones.',
      'Do NOT provoke wildlife or play loud audio in quiet woodland habitats.',
      'Do NOT drive recklessly on steep, misty mountain bends at night.',
    ],
    'Mysterious Buildings': [
      'Do NOT trespass into private villas, active hotels, courts, or locked compounds without permission.',
      'Do NOT tamper with electrical panels, old doors, or fragile wooden floors.',
      'Do NOT film or photograph private residents or security staff without consent.',
      'Do NOT attempt unauthorized overnight stays or paranormal rituals on private property.',
    ],
    'Historical Mystery Sites': [
      'Do NOT cross railway tracks, memorial barriers, or restricted monument cordons.',
      'Do NOT disrespect solemn war memorials, graves, or religious sanctuaries.',
      'Do NOT touch delicate historical plaques, tombs, or archival displays.',
      'Do NOT visit outside official public hours managed by ASI or local authorities.',
    ],
    'Paranormal Folklore Locations': [
      'Do NOT stop vehicles on blind highway curves, narrow mountain passes, or unlit bends.',
      'Do NOT ignore altitude sickness, weather advisories, or BRO/traffic safety signs.',
      'Do NOT litter offerings, plastic, or glass along roadside shrines or passes.',
      'Do NOT mock or disrupt local cultural traditions and beliefs.',
    ],
  };

  const rules = rulesByCategory[loc.category] || rulesByCategory['Paranormal Folklore Locations'];
  const youtubeUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${loc.name} ${loc.state} history documentary`
  )}`;

  return {
    whatPeopleKnow,
    whatInvestigatorsSay,
    isInvestigated,
    investigationStatus: isInvestigated
      ? 'DOCUMENTED FIELD INVESTIGATION'
      : 'FOLKLORE & ORAL TRADITION',
    visit: loc.visit || catGuide.visit,
    safety: loc.safety || catGuide.safety,
    facts,
    rules,
    youtubeUrl,
  };
}
