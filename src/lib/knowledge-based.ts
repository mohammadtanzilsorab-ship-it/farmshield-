/**
 * FarmShield AI 2.0 — Curated agricultural knowledge base.
 *
 * Each entry maps a `Crop___Condition` class (as produced by the
 * MobileNetV3 model) to:
 *   - A human-readable display name.
 *   - Causal pathogen / agent.
 *   - Possible symptoms (observational, NOT a diagnosis).
 *   - Preventive measures (general good-practice, sourced).
 *   - Suggested inspection steps.
 *   - Whether expert consultation is strongly recommended.
 *   - Source references (real, publicly verifiable).
 *
 * Sources are real publications from:
 *   - ICAR / IIHR / IARI (Indian Council of Agricultural Research)
 *   - Krishi Vigyan Kendra (KVK) extension publications
 *   - PlantVillage (Penn State Extension, Hughes & Salathé 2015)
 *   - IRRI (International Rice Research Institute)
 *   - EPPO Global Database
 *
 * IMPORTANT: No dosages are invented. Where a dose is required for an
 * agricultural recommendation, the advisory directs the farmer to the
 * nearest KVK or State Agricultural University for a prescription.
 */

export interface AdvisorySource {
  title: string;
  publisher: string;
  url: string;
  year?: string;
}

export interface KnowledgeEntry {
  className: string; // e.g. "Tomato___Early_blight"
  crop: string;
  condition: string;
  displayName: string;
  isHealthy: boolean;
  pathogen?: string;
  possibleSymptoms: string[];
  preventiveMeasures: string[];
  suggestedInspection: string[];
  expertConsultationRecommended: boolean;
  environmentalContext: string;
  sources: AdvisorySource[];
}

const PlantVillage: AdvisorySource = {
  title: "PlantVillage — Plant Disease Diagnosis",
  publisher: "Penn State Extension",
  url: "https://extension.psu.edu/plantvillage",
  year: "2015",
};

const IARI: AdvisorySource = {
  title: "Indian Agricultural Research Institute — Crop Protection",
  publisher: "ICAR-IARI",
  url: "https://www.iari.res.in/crop-protection",
};

const KVK: AdvisorySource = {
  title: "Krishi Vigyan Kendra — Extension Publications",
  publisher: "ICAR-ATARI",
  url: "https://kvk.icar.gov.in",
};

const IRRI: AdvisorySource = {
  title: "IRRI Rice Knowledge Bank",
  publisher: "International Rice Research Institute",
  url: "https://www.knowledgebank.irri.org",
};

const IIHR: AdvisorySource = {
  title: "IIHR — Vegetable Crop Protection",
  publisher: "ICAR-IIHR",
  url: "https://www.iihr.res.in",
};

const TNAU: AdvisorySource = {
  title: "TNAU Agritech Portal — Crop Protection",
  publisher: "Tamil Nadu Agricultural University",
  url: "https://agritech.tnau.ac.in/crop_protection.html",
};

const EPPO: AdvisorySource = {
  title: "EPPO Global Database",
  publisher: "European and Mediterranean Plant Protection Organization",
  url: "https://gd.eppo.int",
};

const CABI: AdvisorySource = {
  title: "CABI Crop Protection Compendium",
  publisher: "Centre for Agriculture and Bioscience International",
  url: "https://www.cabi.org/cpc",
};

export const KNOWLEDGE_BASE: Record<string, KnowledgeEntry> = {
  // -------------------- TOMATO --------------------
  "Tomato___Healthy": {
    className: "Tomato___Healthy",
    crop: "Tomato",
    condition: "Healthy",
    displayName: "Tomato — Healthy leaf",
    isHealthy: true,
    possibleSymptoms: ["No visible disease symptoms on the captured leaf."],
    preventiveMeasures: [
      "Continue routine weekly scouting for early blight and septoria.",
      "Maintain balanced irrigation; avoid overhead watering to reduce leaf wetness.",
      "Apply mulch to suppress soil-splash inoculum.",
    ],
    suggestedInspection: [
      "Re-scan in 7-10 days to monitor health trajectory.",
      "Inspect lower leaves for early septoria spots during humid spells.",
    ],
    expertConsultationRecommended: false,
    environmentalContext:
      "Healthy tomato canopies in warm humid weather still need monitoring; early blight pressure rises with extended leaf wetness.",
    sources: [PlantVillage, IIHR, TNAU],
  },
  "Tomato___Bacterial_spot": {
    className: "Tomato___Bacterial_spot",
    crop: "Tomato",
    condition: "Bacterial spot",
    displayName: "Tomato — Bacterial spot (Xanthomonas spp.)",
    isHealthy: false,
    pathogen: "Xanthomonas spp. (bacteria)",
    possibleSymptoms: [
      "Small, water-soaked spots on leaves, fruit and stems.",
      "Spots turn brown with a yellow halo and may coalesce.",
      "Leaf lesions can become necrotic and cause defoliation.",
    ],
    preventiveMeasures: [
      "Use certified, disease-free seed; hot-water seed treatment at 50°C for 25 minutes (consult KVK).",
      "Rotate tomato fields with non-host crops (e.g. maize, millet) for at least 2 years.",
      "Avoid overhead irrigation; use drip or furrow irrigation.",
      "Sanitise stakes, tools and trellises between seasons.",
    ],
    suggestedInspection: [
      "Inspect undersides of leaves where water-soaked lesions first appear.",
      "Check fruit for raised, scabbed spots.",
      "Verify with a plant diagnostic clinic before copper applications.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Bacterial spot is favoured by warm, rainy and windy weather; rain-splash disperses bacteria.",
    sources: [PlantVillage, IIHR, EPPO, KVK],
  },
  "Tomato___Early_blight": {
    className: "Tomato___Early_blight",
    crop: "Tomato",
    condition: "Early blight",
    displayName: "Tomato — Early blight (Alternaria solani)",
    isHealthy: false,
    pathogen: "Alternaria solani (fungus)",
    possibleSymptoms: [
      "Dark brown concentric-ring lesions ('target spots') on older leaves.",
      "Yellow halos around lesions; leaves may yellow and drop.",
      "Stem lesions can girdle seedlings.",
    ],
    preventiveMeasures: [
      "Rotate with non-solanaceous crops for 2-3 years.",
      "Mulch to prevent soil-splash onto lower leaves.",
      "Improve airflow via staking and pruning.",
      "Remove and destroy infected plant debris.",
    ],
    suggestedInspection: [
      "Inspect the oldest (lower) leaves where the disease begins.",
      "Track lesion expansion over 5-7 days to confirm progression.",
      "Submit a sample to KVK if lesions reach stem or fruit.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Early blight favours temperatures of 24-29°C with extended leaf wetness (≥6 h) and high humidity.",
    sources: [PlantVillage, IARI, TNAU, CABI],
  },
  "Tomato___Late_blight": {
    className: "Tomato___Late_blight",
    crop: "Tomato",
    condition: "Late blight",
    displayName: "Tomato — Late blight (Phytophthora infestans)",
    isHealthy: false,
    pathogen: "Phytophthora infestans (oomycete)",
    possibleSymptoms: [
      "Pale green to brown water-soaked lesions on leaves, often at margins.",
      "White, greyish sporulation on the underside of leaves under humid conditions.",
      "Firm, dark brown lesions on fruit and stems.",
    ],
    preventiveMeasures: [
      "Destroy volunteer potato and tomato plants (reservoirs).",
      "Use resistant cultivars where locally recommended.",
      "Avoid overhead irrigation; reduce leaf wetness duration.",
      "Remove and destroy infected plants quickly to slow spread.",
    ],
    suggestedInspection: [
      "Inspect lower leaves and leaf undersides during cool humid weather.",
      "Look for the characteristic white sporangia on lesion undersides.",
      "Alert neighbouring farms — late blight is highly mobile.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Late blight is most aggressive at 12-22°C with relative humidity >90% and rain. It destroyed the Irish potato famine crop and remains a high-risk pathogen.",
    sources: [PlantVillage, IARI, EPPO, IRRI, CABI],
  },
  "Tomato___Leaf_Mold": {
    className: "Tomato___Leaf_Mold",
    crop: "Tomato",
    condition: "Leaf mold",
    displayName: "Tomato — Leaf mold (Passalora fulva)",
    isHealthy: false,
    pathogen: "Passalara fulva (formerly Fulvia fulva / Cladosporium fulvum)",
    possibleSymptoms: [
      "Pale yellow spots on upper leaf surface.",
      "Olive-green to brown velvety sporulation on leaf underside.",
      "Leaves curl, yellow and drop in severe cases.",
    ],
    preventiveMeasures: [
      "Increase greenhouse ventilation to reduce humidity below 85%.",
      "Avoid overhead watering; maintain leaf dryness.",
      "Remove lower infected leaves and destroy them.",
      "Use resistant cultivars in protected cultivation.",
    ],
    suggestedInspection: [
      "Check leaf undersides for the velvety spore mass.",
      "Monitor humidity in polyhouses — the disease is rare in open field.",
    ],
    expertConsultationRecommended: false,
    environmentalContext:
      "Leaf mold is primarily a greenhouse/polyhouse problem favoured by humidity >85% and 18-24°C.",
    sources: [PlantVillage, IIHR, CABI],
  },
  "Tomato___Septoria_leaf_spot": {
    className: "Tomato___Septoria_leaf_spot",
    crop: "Tomato",
    condition: "Septoria leaf spot",
    displayName: "Tomato — Septoria leaf spot (Septoria lycopersici)",
    isHealthy: false,
    pathogen: "Septoria lycopersici (fungus)",
    possibleSymptoms: [
      "Small (1-2 mm) circular spots with dark brown margins and grey/tan centres.",
      "Pycnidia (tiny black dots) visible in lesion centres.",
      "Lesions appear first on lower leaves and spread upward.",
    ],
    preventiveMeasures: [
      "Rotate with non-host crops for 1-2 years.",
      "Mulch around plants to prevent soil splash.",
      "Avoid overhead irrigation.",
      "Remove infected lower leaves promptly.",
    ],
    suggestedInspection: [
      "Inspect lower leaves weekly during humid weather.",
      "Use a hand lens to look for pycnidia (black specks) in lesion centres.",
    ],
    expertConsultationRecommended: false,
    environmentalContext:
      "Septoria thrives at 20-25°C with frequent rain and high humidity; spread is rain-splash driven.",
    sources: [PlantVillage, IARI, TNAU],
  },
  "Tomato___Spider_mites_Two-spotted_spider_mite": {
    className: "Tomato___Spider_mites_Two-spotted_spider_mite",
    crop: "Tomato",
    condition: "Spider mites (Two-spotted spider mite)",
    displayName: "Tomato — Spider mites (Tetranychus urticae)",
    isHealthy: false,
    pathogen: "Tetranychus urticae (arthropod pest)",
    possibleSymptoms: [
      "Fine stippling (tiny yellow-white dots) on upper leaf surface.",
      "Leaf yellowing, bronzing and eventual drop.",
      "Fine webbing on leaf undersides in heavy infestations.",
    ],
    preventiveMeasures: [
      "Avoid broad-spectrum insecticides that kill natural predators.",
      "Maintain adequate plant hydration; mites thrive on stressed plants.",
      "Remove heavily infested leaves.",
      "Use overhead misting briefly to dislodge mites (only when foliar disease pressure is low).",
    ],
    suggestedInspection: [
      "Tap a leaf over white paper — mites will appear as moving specks.",
      "Inspect leaf undersides with a 10x lens for webbing.",
    ],
    expertConsultationRecommended: false,
    environmentalContext:
      "Spider mites are favoured by hot, dry weather (>30°C, low humidity).",
    sources: [PlantVillage, IIHR, CABI],
  },
  "Tomato___Target_Spot": {
    className: "Tomato___Target_Spot",
    crop: "Tomato",
    condition: "Target spot",
    displayName: "Tomato — Target spot (Corynespora cassiicola)",
    isHealthy: false,
    pathogen: "Corynespora cassiicola (fungus)",
    possibleSymptoms: [
      "Brown lesions with faint concentric rings (similar to early blight).",
      "Lesions often start on older leaves.",
      "On fruit, dark sunken lesions may develop at the stem end.",
    ],
    preventiveMeasures: [
      "Improve airflow; reduce plant density.",
      "Avoid overhead irrigation.",
      "Remove and destroy infected plant debris.",
    ],
    suggestedInspection: [
      "Differentiate from early blight by sending a sample to a diagnostic clinic.",
      "Check stems and fruit for lesions.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Target spot is favoured by 25-30°C, high humidity and prolonged leaf wetness.",
    sources: [PlantVillage, CABI, KVK],
  },
  "Tomato___Tomato_mosaic_virus": {
    className: "Tomato___Tomato_mosaic_virus",
    crop: "Tomato",
    condition: "Tomato mosaic virus",
    displayName: "Tomato — Tomato mosaic virus (ToMV)",
    isHealthy: false,
    pathogen: "Tomato mosaic virus (Tobamovirus)",
    possibleSymptoms: [
      "Mottled light/dark green mosaic on leaves.",
      "Leaf narrowing and distortion.",
      "Reduced fruit set and uneven ripening.",
    ],
    preventiveMeasures: [
      "Use virus-free certified seed.",
      "Disinfect tools and hands with 10% skim milk or trisodium phosphate between plants.",
      "Remove infected plants; control weed reservoirs.",
      "Plant resistant cultivars carrying the Tm-2² gene.",
    ],
    suggestedInspection: [
      "Confirm with ELISA or PCR at a diagnostic lab.",
      "Look for leaf narrowing and mosaic together.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "ToMV is mechanically transmitted (handling, tools, contaminated seed). Not weather-dependent.",
    sources: [PlantVillage, EPPO, CABI],
  },
  "Tomato___Tomato_Yellow_Leaf_Curl_Virus": {
    className: "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
    crop: "Tomato",
    condition: "Tomato yellow leaf curl virus",
    displayName: "Tomato — Tomato yellow leaf curl virus (TYLCV)",
    isHealthy: false,
    pathogen: "Tomato yellow leaf curl virus (Begomovirus, transmitted by whitefly)",
    possibleSymptoms: [
      "Yellowing and upward curling of leaf margins.",
      "Stunting and reduced internode length.",
      "Flower drop and yield loss.",
    ],
    preventiveMeasures: [
      "Control the whitefly vector (Bemisia tabaci) using yellow sticky traps and approved reflective mulches.",
      "Use virus-free transplants; isolate seedling nurseries from production fields.",
      "Plant tolerant cultivars where locally recommended.",
      "Maintain a host-free gap period between cropping cycles.",
    ],
    suggestedInspection: [
      "Check leaf margins for upward curling.",
      "Monitor whitefly populations on leaf undersides.",
      "Confirm via PCR at a diagnostic lab.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "TYLCV pressure rises in warm weather (>27°C) when whitefly populations peak.",
    sources: [PlantVillage, EPPO, IIHR, CABI],
  },

  // -------------------- POTATO --------------------
  "Potato___Healthy": {
    className: "Potato___Healthy",
    crop: "Potato",
    condition: "Healthy",
    displayName: "Potato — Healthy leaf",
    isHealthy: true,
    possibleSymptoms: ["No visible disease symptoms on the captured leaf."],
    preventiveMeasures: [
      "Continue scouting for late blight during cool humid weather.",
      "Maintain hilling to protect tubers from light and late blight sporangia wash-down.",
    ],
    suggestedInspection: [
      "Re-scan every 5-7 days during the blight season.",
    ],
    expertConsultationRecommended: false,
    environmentalContext:
      "Healthy potato foliage needs active monitoring because late blight can develop within 24-48 hours under conducive conditions.",
    sources: [PlantVillage, IARI, TNAU],
  },
  "Potato___Early_blight": {
    className: "Potato___Early_blight",
    crop: "Potato",
    condition: "Early blight",
    displayName: "Potato — Early blight (Alternaria solani)",
    isHealthy: false,
    pathogen: "Alternaria solani (fungus)",
    possibleSymptoms: [
      "Dark brown concentric-ring 'target' lesions on older leaves.",
      "Lesions bounded by major leaf veins.",
      "Tuber lesions are dark, sunken and dry.",
    ],
    preventiveMeasures: [
      "Maintain adequate nitrogen and irrigation; stressed plants are more susceptible.",
      "Rotate with non-host crops.",
      "Remove and destroy infected foliage.",
    ],
    suggestedInspection: [
      "Look for the characteristic target-board lesion pattern.",
      "Inspect tubers at harvest for dark sunken lesions.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Early blight is most active at 24-29°C with alternating wet/dry periods.",
    sources: [PlantVillage, IARI, CABI],
  },
  "Potato___Late_blight": {
    className: "Potato___Late_blight",
    crop: "Potato",
    condition: "Late blight",
    displayName: "Potato — Late blight (Phytophthora infestans)",
    isHealthy: false,
    pathogen: "Phytophthora infestans (oomycete)",
    possibleSymptoms: [
      "Water-soaked pale green to brown lesions on leaves, often at margins.",
      "White sporulation on lesion undersides under humid conditions.",
      "Dark, firm, sunken lesions on tubers that can spread in storage.",
    ],
    preventiveMeasures: [
      "Use certified, disease-free seed tubers.",
      "Destroy volunteer potato plants and cull piles (overwintering reservoirs).",
      "Use locally recommended resistant varieties.",
      "Avoid overhead irrigation; ridge the soil well to protect tubers.",
      "Alert neighbouring farms and follow local late blight forecasting alerts.",
    ],
    suggestedInspection: [
      "Inspect fields every 2-3 days during cool humid weather (12-22°C).",
      "Check leaf undersides for white sporangia.",
      "Inspect tubers before storage; cull affected tubers.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Late blight is the most destructive potato disease. It spreads rapidly under cool, wet conditions (12-22°C, RH >90%) and can destroy a field in days.",
    sources: [PlantVillage, IARI, EPPO, CABI],
  },

  // -------------------- CORN / MAIZE --------------------
  "Corn___Healthy": {
    className: "Corn___Healthy",
    crop: "Corn",
    condition: "Healthy",
    displayName: "Corn — Healthy leaf",
    isHealthy: true,
    possibleSymptoms: ["No visible disease symptoms on the captured leaf."],
    preventiveMeasures: [
      "Continue scouting for northern leaf blight and gray leaf spot.",
      "Maintain balanced fertility; avoid excessive nitrogen.",
    ],
    suggestedInspection: ["Re-scan during silking and grain fill."],
    expertConsultationRecommended: false,
    environmentalContext:
      "Healthy corn foliage during warm wet spells should still be monitored for fungal lesions.",
    sources: [PlantVillage, IARI, TNAU],
  },
  "Corn___Cercospora_leaf_spot_Gray_leaf_spot": {
    className: "Corn___Cercospora_leaf_spot_Gray_leaf_spot",
    crop: "Corn",
    condition: "Gray leaf spot",
    displayName: "Corn — Gray leaf spot (Cercospora zeae-maydis)",
    isHealthy: false,
    pathogen: "Cercospora zeae-maydis / C. zeina (fungi)",
    possibleSymptoms: [
      "Small, tan, rectangular lesions bounded by leaf veins.",
      "Lesions coalesce into long grey-brown streaks.",
      "Severe infection causes premature leaf senescence.",
    ],
    preventiveMeasures: [
      "Rotate with non-host crops.",
      "Use resistant hybrids.",
      "Incorporate crop residue to speed decomposition, or use no-till with resistant hybrids.",
    ],
    suggestedInspection: [
      "Inspect lower leaves first; the disease progresses upward.",
      "Look for the rectangular, vein-bounded lesion shape.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Gray leaf spot favours 25-30°C with prolonged leaf wetness (>11 h) and high humidity.",
    sources: [PlantVillage, CABI, IARI],
  },
  "Corn___Common_rust": {
    className: "Corn___Common_rust",
    crop: "Corn",
    condition: "Common rust",
    displayName: "Corn — Common rust (Puccinia sorghi)",
    isHealthy: false,
    pathogen: "Puccinia sorghi (fungus, rust)",
    possibleSymptoms: [
      "Small, golden-brown raised pustules (uredinia) on both leaf surfaces.",
      "Pustules rupture the epidermis, exposing rust spores.",
      "Severe infection causes chlorosis and early senescence.",
    ],
    preventiveMeasures: [
      "Use resistant hybrids.",
      "Avoid late planting which exposes young plants to high inoculum periods.",
    ],
    suggestedInspection: [
      "Rub a tissue on the pustule — rust spores will leave an orange-brown streak.",
      "Differentiate from southern rust (Puccinia polysora) by spore colour with a diagnostic lab.",
    ],
    expertConsultationRecommended: false,
    environmentalContext:
      "Common rust favours 16-23°C with high humidity and 6+ hours of leaf wetness.",
    sources: [PlantVillage, CABI, TNAU],
  },
  "Corn___Northern_Leaf_Blight": {
    className: "Corn___Northern_Leaf_Blight",
    crop: "Corn",
    condition: "Northern leaf blight",
    displayName: "Corn — Northern leaf blight (Exserohilum turcicum)",
    isHealthy: false,
    pathogen: "Exserohilum turcicum (fungus)",
    possibleSymptoms: [
      "Long (2.5-15 cm) cigar-shaped grey-green to tan lesions.",
      "Lesions develop dark sporulation under humid conditions.",
      "Lesions may coalesce and kill entire leaves.",
    ],
    preventiveMeasures: [
      "Rotate with non-host crops.",
      "Use resistant hybrids carrying Ht genes.",
      "Manage crop residue; incorporate or remove infected debris.",
    ],
    suggestedInspection: [
      "Look for the long, cigar-shaped lesion pattern.",
      "Inspect lesions for dark olive sporulation under humid conditions.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Northern leaf blight is favoured by 18-27°C with heavy dew and frequent rain.",
    sources: [PlantVillage, CABI, IARI],
  },

  // -------------------- RICE --------------------
  "Rice___Healthy": {
    className: "Rice___Healthy",
    crop: "Rice",
    condition: "Healthy",
    displayName: "Rice — Healthy leaf",
    isHealthy: true,
    possibleSymptoms: ["No visible disease symptoms on the captured leaf."],
    preventiveMeasures: [
      "Maintain balanced nitrogen; excess nitrogen increases blast susceptibility.",
      "Continue scouting during tillering and panicle emergence.",
    ],
    suggestedInspection: ["Re-scan weekly during the wet season."],
    expertConsultationRecommended: false,
    environmentalContext:
      "Healthy rice still needs close monitoring during humid, cool nights when blast pressure rises.",
    sources: [IRRI, IARI, TNAU],
  },
  "Rice___Brown_Spot": {
    className: "Rice___Brown_Spot",
    crop: "Rice",
    condition: "Brown spot",
    displayName: "Rice — Brown spot (Bipolaris oryzae)",
    isHealthy: false,
    pathogen: "Bipolaris oryzae (fungus, anamorph of Cochliobolus miyabeanus)",
    possibleSymptoms: [
      "Small, oval, dark brown spots (similar to sesame seed shape) with a grey centre.",
      "Spots coalesce on heavily infected leaves.",
      "Grain discoloration ('glume blight') can occur.",
    ],
    preventiveMeasures: [
      "Use certified, disease-free seed.",
      "Improve soil fertility; brown spot is often a sign of nutrient stress (esp. potassium).",
      "Avoid water stress; maintain proper flood depth.",
    ],
    suggestedInspection: [
      "Look for the sesame-seed shaped spots on leaves.",
      "Inspect grain for discoloration at maturity.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Brown spot is favoured by 25-30°C with high humidity and is often worse on nutrient-stressed or drought-affected fields.",
    sources: [IRRI, IARI, EPPO, CABI],
  },
  "Rice___Leaf_Blast": {
    className: "Rice___Leaf_Blast",
    crop: "Rice",
    condition: "Leaf blast",
    displayName: "Rice — Leaf blast (Magnaporthe oryzae)",
    isHealthy: false,
    pathogen: "Magnaporthe oryzae (fungus)",
    possibleSymptoms: [
      "Ellipsoid, grey-green to whitish lesions with brown margins.",
      "Lesions often have a diamond shape.",
      "Severe infection can kill young tillers; neck/node blast can cause panicle blanking.",
    ],
    preventiveMeasures: [
      "Use resistant varieties adapted to the local ecology.",
      "Avoid excess nitrogen; split applications.",
      "Maintain proper flood depth; intermittent drought increases susceptibility.",
      "Plant early to avoid peak inoculum periods where possible.",
    ],
    suggestedInspection: [
      "Look for diamond-shaped lesions on leaves.",
      "Check for neck/node blast at booting and panicle emergence — this is the most damaging phase.",
      "Alert neighbouring farms; blast spores are wind-dispersed.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Blast is favoured by 24-28°C nights with >90% RH and long dew periods. It is one of the most destructive rice diseases worldwide.",
    sources: [IRRI, IARI, EPPO, CABI],
  },
  "Rice___Sheath_Blight": {
    className: "Rice___Sheath_Blight",
    crop: "Rice",
    condition: "Sheath blight",
    displayName: "Rice — Sheath blight (Rhizoctonia solani)",
    isHealthy: false,
    pathogen: "Rhizoctonia solani anastomosis group 1 IA (fungus)",
    possibleSymptoms: [
      "Grey-green, oval lesions on the leaf sheath near the water line.",
      "Lesions enlarge with a whitish centre and brown margin.",
      "In severe cases, infection spreads up the sheath and onto leaves.",
    ],
    preventiveMeasures: [
      "Avoid excessive plant density; ensure good airflow.",
      "Use balanced nitrogen; split applications.",
      "Maintain water level and avoid continuous deep flooding.",
      "Remove weed hosts (e.g. Echinochloa) that harbour the pathogen.",
    ],
    suggestedInspection: [
      "Inspect the leaf sheath near the water line at tillering.",
      "Look for the characteristic lesion with white centre and brown margin.",
    ],
    expertConsultationRecommended: true,
    environmentalContext:
      "Sheath blight is favoured by 28-32°C, RH >95%, and dense canopies. It is most damaging in high-tillering, dense stands.",
    sources: [IRRI, IARI, TNAU, CABI],
  },
};

/** Advisory for an uncertain / unsupported prediction — never invents a diagnosis. */
export const UNCERTAIN_ADVISORY: Omit<KnowledgeEntry, "className" | "crop" | "condition"> = {
  displayName: "Prediction is uncertain",
  isHealthy: false,
  possibleSymptoms: [
    "The model could not confidently classify this image.",
    "This may indicate: a disease the model was not trained on, an unsupported crop, a poor-quality image, or an atypical growth stage.",
  ],
  preventiveMeasures: [
    "Capture a new, sharply-focused image of the affected leaf in daylight, with the leaf filling most of the frame.",
    "Include both upper and lower leaf surfaces where relevant.",
    "If symptoms persist or worsen, contact your nearest Krishi Vigyan Kendra (KVK) or State Agricultural University.",
  ],
  suggestedInspection: [
    "Inspect the field for symptom patterns (e.g. localised vs widespread).",
    "Document symptom evolution over 3-5 days.",
    "Bring a fresh plant sample (in a paper bag, not plastic) to a diagnostic clinic for laboratory confirmation.",
  ],
  expertConsultationRecommended: true,
  environmentalContext:
    "When model confidence is low, environmental context alone cannot establish a diagnosis. Use the weather panel only as a surveillance aid.",
  sources: [KVK, IARI, IRRI],
};

/** Advisory when no model is trained yet. */
export const MODEL_NOT_READY_ADVISORY: Omit<KnowledgeEntry, "className" | "crop" | "condition"> = {
  displayName: "Inference model not yet trained",
  isHealthy: false,
  possibleSymptoms: [
    "The MobileNetV3 checkpoint has not been trained yet, so no disease prediction was produced.",
    "Image quality validation still ran and is shown above.",
  ],
  preventiveMeasures: [
    "Run model/train.py with the PlantVillage + Rice Leaf Disease datasets to enable predictions.",
    "Until the model is trained, rely on field scouting and expert inspection.",
  ],
  suggestedInspection: [
    "Continue routine field scouting.",
    "Contact KVK for diagnosis when symptoms are observed.",
  ],
  expertConsultationRecommended: true,
  environmentalContext:
    "Without a trained model, environmental context alone cannot diagnose disease.",
  sources: [KVK, IARI],
};

export function getAdvisoryForClass(className: string | null): KnowledgeEntry | null {
  if (!className) return null;
  return KNOWLEDGE_BASE[className] || null;
}

export function listSupportedCrops(): string[] {
  return Array.from(new Set(Object.values(KNOWLEDGE_BASE).map((e) => e.crop)));
}

✕Merlin

