FarmShield AI 2.0 — Agricultural Source References
Every advisory produced by FarmShield AI 2.0 cites real, publicly
verifiable publications. No dosages, treatment instructions or source
URLs are invented. The knowledge base is curated in
src/lib/knowledge-base.ts.

Curated sources
Source
Publisher
URL
Used for
PlantVillage — Plant Disease Diagnosis	Penn State Extension	https://extension.psu.edu/plantvillage	General plant disease reference (Hughes & Salathé, 2015)
Indian Agricultural Research Institute — Crop Protection	ICAR-IARI	https://www.iari.res.in/crop-protection	Tomato, potato, corn, rice disease management
Krishi Vigyan Kendra — Extension Publications	ICAR-ATARI	https://kvk.icar.gov.in	Generic expert consultation, KVK finder
IIHR — Vegetable Crop Protection	ICAR-IIHR	https://www.iihr.res.in	Tomato, potato disease management
TNAU Agritech Portal — Crop Protection	Tamil Nadu Agricultural University	https://agritech.tnau.ac.in/crop_protection.html	Tomato, potato, corn, rice disease management
IRRI Rice Knowledge Bank	International Rice Research Institute	https://www.knowledgebank.irri.org	Rice blast, brown spot, sheath blight
EPPO Global Database	European and Mediterranean Plant Protection Organization	https://gd.eppo.int	Pathogen taxonomy, distribution maps
CABI Crop Protection Compendium	Centre for Agriculture and Bioscience International	https://www.cabi.org/cpc	Pathogen biology, integrated management

How sources are attached
Each entry in the knowledge base (KNOWLEDGE_BASE in
src/lib/knowledge-base.ts) carries a sources array. When the model
returns a supported prediction for a class, the corresponding entry's
sources are persisted on the Advisory row and displayed in the
Analysis Results page under Source references.

For uncertain / unsupported / invalid / model_not_ready /
service_unavailable predictions, the advisory falls back to a curated
fallback list that always includes KVK and IARI — so the farmer always
has somewhere to go for help.

What we do NOT include
Pesticide dosages. We never invent fungicide or bactericide
concentrations. The advisory directs the farmer to the nearest KVK
or State Agricultural University for a prescription tailored to their
crop stage, local regulations and resistance-management plan.
Trade names. No brand-name products are mentioned.
Treatment schedules. No "spray every 7 days" style instructions
because the right interval depends on the product, weather and local
extension guidance.
Invented sources. No fake journal citations, no made-up ICAR
bulletin numbers.
Crop-specific source mapping
Tomato
Bacterial spot — PlantVillage, IIHR, EPPO, KVK
Early blight — PlantVillage, IARI, TNAU, CABI
Late blight — PlantVillage, IARI, EPPO, IRRI, CABI
Leaf mold — PlantVillage, IIHR, CABI
Septoria leaf spot — PlantVillage, IARI, TNAU
Spider mites — PlantVillage, IIHR, CABI
Target spot — PlantVillage, CABI, KVK
Tomato mosaic virus — PlantVillage, EPPO, CABI
Tomato yellow leaf curl virus — PlantVillage, EPPO, IIHR, CABI
Potato
Early blight — PlantVillage, IARI, CABI
Late blight — PlantVillage, IARI, EPPO, CABI
Healthy — PlantVillage, IARI, TNAU
Corn (Maize)
Gray leaf spot (Cercospora) — PlantVillage, CABI, IARI
Common rust — PlantVillage, CABI, TNAU
Northern leaf blight — PlantVillage, CABI, IARI
Healthy — PlantVillage, IARI, TNAU
Rice
Brown spot (Bipolaris oryzae) — IRRI, IARI, EPPO, CABI
Leaf blast (Magnaporthe oryzae) — IRRI, IARI, EPPO, CABI
Sheath blight (Rhizoctonia solani) — IRRI, IARI, TNAU, CABI
Healthy — IRRI, IARI, TNAU
Disclaimer
FarmShield AI 2.0 is a hackathon demonstration product. The advisories
summarise publicly available extension literature; they are not a
substitute for in-field diagnosis by a qualified agricultural extension
officer. Always confirm diagnoses with your nearest Krishi Vigyan Kendra
(KVK) before any treatment.
