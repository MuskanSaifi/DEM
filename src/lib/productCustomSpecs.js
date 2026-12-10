export function sanitizeCustomSpecs(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const label = String(item?.label || item?.name || "").trim().slice(0, 80);
    const value = String(item?.value || "").trim().slice(0, 200);
    if (!label || !value) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ label, value });
    if (out.length >= 20) break;
  }
  return out;
}

export function parseMoqQuantity(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const WEIGHT_UNITS = ["Kilogram", "Grams", "Mg", "Ton/Tons"];
const LENGTH_UNITS = ["Meter", "Centimeter", "Inch/Inches", "Feet (ft)"];
const THICKNESS_UNITS = ["Millimeter (mm)", "Centimeter (cm)", "Inch (in)", "Gauge"];

function detectGroup(categoryName = "", subcategoryName = "") {
  const t = `${categoryName} ${subcategoryName}`.toLowerCase();
  if (/(spice|condiment|food|beverage|dairy|fruit|vegetable|agro|agricult|seed|grain|rice|tea|coffee|masala|oil|flour)/.test(t)) {
    return "food";
  }
  if (/(interior|architect|consult|service|design|training|education|marketing|software|event|it service|web devel)/.test(t)) {
    return "service";
  }
  if (/(cloth|textile|fabric|fashion|apparel|footwear|garment|leather|jewel|saree|dress|wear)/.test(t)) {
    return "fashion";
  }
  if (/(furniture|wood|decor|home|kitchen|bathroom|sofa|mattress|furnishing)/.test(t)) {
    return "home";
  }
  if (/(electronic|mobile|computer|laptop|cctv|gadget|electrical|appliance)/.test(t)) {
    return "electronics";
  }
  if (/(cosmetic|beauty|personal care|ayurved|pharma|medicine|health|wellness)/.test(t)) {
    return "beauty";
  }
  if (/(auto|vehicle|tyre|spare|bike|car|scooter)/.test(t)) {
    return "auto";
  }
  if (/(metal|steel|machine|industrial|construction|chemical|mineral|hardware|pipe|wire|sheet|tool)/.test(t)) {
    return "industrial";
  }
  return "general";
}

const PROFILES = {
  food: {
    key: "food",
    title: "Food & spice details",
    hint: "Only fields useful for food, spices and agri products.",
    showMoq: true,
    customLabels: ["Form", "Purity / Grade", "Origin", "Moisture", "Shelf Life", "Packaging"],
    fields: [
      { key: "origin", label: "Origin", type: "text", placeholder: "e.g. Kerala, Rajasthan" },
      { key: "type", label: "Form / Type", type: "text", placeholder: "Whole, Powder, Seeds…" },
      { key: "color", label: "Color", type: "text", placeholder: "e.g. Deep red" },
      { key: "usage", label: "Usage", type: "text", placeholder: "Cooking, masala blend…" },
      { key: "size", label: "Pack size", type: "text", placeholder: "e.g. 100g, 1kg" },
      { key: "weight", label: "Net weight", type: "measure", unitKey: "weightUnit", units: WEIGHT_UNITS, placeholder: "Weight" },
      { key: "feature", label: "Special feature", type: "text", placeholder: "Organic, export quality…" },
    ],
  },
  service: {
    key: "service",
    title: "Service details",
    hint: "Quantity is optional. Describe the service instead.",
    showMoq: false,
    customLabels: ["Service Type", "Project Type", "Area / Coverage", "Duration", "Material Used"],
    fields: [
      { key: "type", label: "Service type", type: "text", placeholder: "Interior design, consulting…" },
      { key: "application", label: "For / Application", type: "text", placeholder: "Homes, offices, factories…" },
      { key: "usage", label: "Scope", type: "text", placeholder: "What is included" },
      { key: "design", label: "Style / Design", type: "text", placeholder: "Modern, traditional…" },
      { key: "feature", label: "Highlights", type: "text", placeholder: "Turnkey, 3D design…" },
      { key: "installationType", label: "Delivery / Install", type: "text", placeholder: "On-site, remote…" },
    ],
  },
  fashion: {
    key: "fashion",
    title: "Apparel & textile details",
    hint: "Size, fabric and finish for clothing and textiles.",
    showMoq: true,
    customLabels: ["Fabric", "GSM", "Size range", "Wash care", "Occasion"],
    fields: [
      { key: "material", label: "Material / Fabric", type: "text", placeholder: "Cotton, silk, polyester…" },
      { key: "color", label: "Color", type: "text", placeholder: "e.g. Navy blue" },
      { key: "size", label: "Size", type: "text", placeholder: "S-XL, Free size…" },
      { key: "design", label: "Design", type: "text", placeholder: "Printed, embroidered…" },
      { key: "type", label: "Type", type: "text", placeholder: "Saree, shirt, fabric roll…" },
      { key: "feature", label: "Features", type: "text", placeholder: "Breathable, stretch…" },
    ],
  },
  home: {
    key: "home",
    title: "Home & furniture details",
    hint: "Dimensions, material and finish for home products.",
    showMoq: true,
    customLabels: ["Room type", "Assembly", "Warranty"],
    fields: [
      { key: "material", label: "Material", type: "text", placeholder: "Wood, metal, fabric…" },
      { key: "woodType", label: "Wood type", type: "text", placeholder: "Sheesham, teak…" },
      { key: "color", label: "Color", type: "text", placeholder: "Walnut, white…" },
      { key: "finish", label: "Finish", type: "text", placeholder: "Matte, polish…" },
      { key: "design", label: "Design", type: "text", placeholder: "Modern, vintage…" },
      { key: "size", label: "Size", type: "text", placeholder: "e.g. 6 seater" },
      { key: "length", label: "Length", type: "measure", unitKey: "lengthUnit", units: LENGTH_UNITS, placeholder: "Length" },
      { key: "width", label: "Width", type: "measure", unitKey: "widthUnit", units: LENGTH_UNITS, placeholder: "Width" },
      { key: "foldable", label: "Foldable", type: "select", options: ["", "Yes", "No"] },
      { key: "usage", label: "Usage", type: "text", placeholder: "Living room, office…" },
    ],
  },
  electronics: {
    key: "electronics",
    title: "Electronics details",
    hint: "Tech specs that buyers look for.",
    showMoq: true,
    customLabels: ["Voltage", "Warranty", "Model", "Power"],
    fields: [
      { key: "type", label: "Type", type: "text", placeholder: "Mobile, inverter, CCTV…" },
      { key: "processorType", label: "Processor / Chip", type: "text", placeholder: "Optional" },
      { key: "color", label: "Color", type: "text", placeholder: "Black, silver…" },
      { key: "size", label: "Size / Screen", type: "text", placeholder: "6.5 inch, 1 kVA…" },
      { key: "feature", label: "Key features", type: "text", placeholder: "WiFi, waterproof…" },
      { key: "usage", label: "Usage", type: "text", placeholder: "Home, industrial…" },
    ],
  },
  beauty: {
    key: "beauty",
    title: "Beauty & wellness details",
    hint: "Ingredients and pack details for personal care.",
    showMoq: true,
    customLabels: ["Skin type", "Volume", "Ingredients", "Shelf life"],
    fields: [
      { key: "type", label: "Type", type: "text", placeholder: "Cream, oil, tablet…" },
      { key: "origin", label: "Origin", type: "text", placeholder: "Ayurvedic, herbal…" },
      { key: "color", label: "Color / Shade", type: "text", placeholder: "Optional" },
      { key: "size", label: "Pack size", type: "text", placeholder: "50ml, 100g…" },
      { key: "feature", label: "Benefits", type: "text", placeholder: "Paraben free…" },
      { key: "usage", label: "How to use", type: "text", placeholder: "Daily, weekly…" },
    ],
  },
  auto: {
    key: "auto",
    title: "Auto parts details",
    hint: "Fitment and material for vehicle products.",
    showMoq: true,
    customLabels: ["Vehicle model", "OEM / Aftermarket", "Warranty"],
    fields: [
      { key: "type", label: "Part type", type: "text", placeholder: "Filter, tyre, lamp…" },
      { key: "material", label: "Material", type: "text", placeholder: "Rubber, steel…" },
      { key: "size", label: "Size", type: "text", placeholder: "e.g. 165/80 R14" },
      { key: "color", label: "Color", type: "text", placeholder: "Optional" },
      { key: "feature", label: "Features", type: "text", placeholder: "OEM fitment…" },
      { key: "application", label: "Fits / Application", type: "text", placeholder: "Swift, tractor…" },
    ],
  },
  industrial: {
    key: "industrial",
    title: "Industrial specifications",
    hint: "Dimensions and material for industrial goods.",
    showMoq: true,
    customLabels: ["Grade", "Standard / IS", "Tolerance"],
    fields: [
      { key: "material", label: "Material", type: "text", placeholder: "MS, SS, alloy…" },
      { key: "metalType", label: "Metal type", type: "text", placeholder: "Mild steel, copper…" },
      { key: "finish", label: "Finish", type: "text", placeholder: "Galvanized, painted…" },
      { key: "shape", label: "Shape", type: "text", placeholder: "Round, sheet, coil…" },
      { key: "thickness", label: "Thickness", type: "measure", unitKey: "thicknessUnit", units: THICKNESS_UNITS, placeholder: "Thickness" },
      { key: "width", label: "Width", type: "measure", unitKey: "widthUnit", units: LENGTH_UNITS, placeholder: "Width" },
      { key: "length", label: "Length", type: "measure", unitKey: "lengthUnit", units: LENGTH_UNITS, placeholder: "Length" },
      { key: "weight", label: "Weight", type: "measure", unitKey: "weightUnit", units: WEIGHT_UNITS, placeholder: "Weight" },
      { key: "coating", label: "Coating", type: "text", placeholder: "Zinc, powder coat…" },
      { key: "usage", label: "Usage", type: "text", placeholder: "Construction, OEM…" },
    ],
  },
  general: {
    key: "general",
    title: "Product details",
    hint: "Fill what applies. You can add extra specs below.",
    showMoq: true,
    customLabels: ["Grade", "Origin", "Packaging", "Usage"],
    fields: [
      { key: "type", label: "Type", type: "text", placeholder: "What kind of product" },
      { key: "material", label: "Material", type: "text", placeholder: "Optional" },
      { key: "color", label: "Color", type: "text", placeholder: "Optional" },
      { key: "size", label: "Size", type: "text", placeholder: "Optional" },
      { key: "usage", label: "Usage", type: "text", placeholder: "Where it is used" },
      { key: "origin", label: "Origin", type: "text", placeholder: "Optional" },
      { key: "feature", label: "Features", type: "text", placeholder: "Optional" },
    ],
  },
};

export function getSpecProfile(categoryName = "", subcategoryName = "") {
  const group = detectGroup(categoryName, subcategoryName);
  return PROFILES[group] || PROFILES.general;
}

export function suggestedSpecLabels(productType, categoryName, subcategoryName) {
  if (categoryName || subcategoryName) {
    return getSpecProfile(categoryName, subcategoryName).customLabels;
  }
  return getSpecProfile("", productType || "").customLabels;
}

export function emptyCustomSpecsFor(categoryName, subcategoryName) {
  return getSpecProfile(categoryName, subcategoryName).customLabels.map((label) => ({
    label,
    value: "",
  }));
}

export function mergeCustomSpecsForEdit(existing, categoryName, subcategoryName) {
  const have = Array.isArray(existing) ? existing : [];
  const byLabel = new Map();
  have.forEach((row) => {
    const label = String(row?.label || "").trim();
    if (!label) return;
    byLabel.set(label.toLowerCase(), { label, value: String(row.value || "") });
  });
  const suggested = emptyCustomSpecsFor(categoryName, subcategoryName);
  const out = suggested.map((row) => byLabel.get(row.label.toLowerCase()) || row);
  have.forEach((row) => {
    const label = String(row?.label || "").trim();
    if (!label) return;
    if (!out.some((x) => x.label.toLowerCase() === label.toLowerCase())) {
      out.push({ label, value: String(row.value || "") });
    }
  });
  if (!out.length) out.push({ label: "", value: "" });
  return out;
}
