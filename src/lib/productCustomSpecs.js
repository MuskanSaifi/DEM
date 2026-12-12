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

const SPEC_LABELS = {
  productType: "Product Type",
  material: "Material",
  finish: "Finish",
  thicknessTolerance: "Thickness Tolerance",
  width: "Width",
  length: "Length",
  weight: "Weight",
  metalsType: "Metals Type",
  widthTolerance: "Width Tolerance",
  shape: "Shape",
  size: "Size",
  productName: "Product Name",
  thickness: "Thickness",
  color: "Color",
  coating: "Coating",
  woodType: "Wood Type",
  usage: "Usage",
  processorType: "Processor / Chip",
  type: "Type",
  design: "Design",
  feature: "Features",
  metalType: "Metal Type",
  application: "Application",
  finishing: "Finishing",
  origin: "Origin",
  finishType: "Finish Type",
  installationType: "Installation / Delivery",
  otherMaterial: "Other Material",
  coverMaterial: "Cover Material",
  foldable: "Foldable",
};

const MEASURE_UNITS = {
  weight: "weightUnit",
  length: "lengthUnit",
  width: "widthUnit",
  thickness: "thicknessUnit",
  thicknessTolerance: "thicknessToleranceUnit",
  widthTolerance: "widthToleranceUnit",
};

function isAutoProductType(product, value) {
  const v = String(value || "").trim().toLowerCase();
  if (!v) return false;
  const cat = String(product.category?.name || product.category || "").trim().toLowerCase();
  const sub = String(product.subCategory?.name || product.subCategory || "").trim().toLowerCase();
  return Boolean((cat && v === cat) || (sub && v === sub));
}

export function isMeaningfulValue(value, key = "") {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) {
    return value.some((item) => isMeaningfulValue(item, key));
  }
  if (typeof value === "boolean") return value === true;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return false;
    if (String(key).toLowerCase() === "gst") return true;
    return value !== 0;
  }
  if (typeof value === "object") {
    return Object.entries(value).some(([k, v]) => isMeaningfulValue(v, k));
  }
  const s = String(value).trim();
  if (!s || /^n\/?a$/i.test(s)) return false;
  const k = String(key).toLowerCase();
  if (k === "sampleavailable" || k === "isreturnable" || k === "foldable") {
    return /^(yes|true)$/i.test(s);
  }
  if (k === "shippingtype" && /^free$/i.test(s)) return false;
  if (k === "sellingpricetype" && /^fixed$/i.test(s)) return false;
  if (s === "0") return k === "gst";
  return true;
}

function formatDisplayValue(value, unit) {
  if (Array.isArray(value)) return value.filter(Boolean).join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const s = String(value).trim();
  const u = String(unit || "").trim();
  return u ? `${s} ${u}` : s;
}

function countFilledSpecs(product) {
  const specs = product.specifications || {};
  const profile = getSpecProfile(product.category?.name, product.subCategory?.name);
  const counted = new Set();
  let filled = 0;
  const mark = (key, value) => {
    if (!key || counted.has(key)) return;
    if (key === "productType" && isAutoProductType(product, value)) return;
    if (!isMeaningfulValue(value, key)) return;
    counted.add(key);
    filled += 1;
  };
  (profile.fields || []).forEach((field) => mark(field.key, specs[field.key]));
  Object.keys(SPEC_LABELS).forEach((key) => mark(key, specs[key]));
  (Array.isArray(specs.customSpecs) ? specs.customSpecs : []).forEach((row) => {
    const label = String(row?.label || "").trim();
    if (!label || counted.has(`custom:${label.toLowerCase()}`)) return;
    if (!isMeaningfulValue(row?.value, label)) return;
    counted.add(`custom:${label.toLowerCase()}`);
    filled += 1;
  });
  return { filled, expected: 4 };
}

function countFilledTrade(product) {
  const info = product.tradeInformation || {};
  const shop = product.tradeShopping || {};
  const items = [
    ["brandName", shop.brandName],
    ["gst", shop.gst],
    ["sellingPriceType", shop.sellingPriceType],
    ["fixedSellingPrice", shop.fixedSellingPrice],
    ["packSize", shop.packSize],
    ["stockQuantity", shop.stockQuantity ?? product.stockQuantity],
    ["supplyAbility", info.supplyAbility],
    ["deliveryTime", info.deliveryTime],
    ["paymentTerms", info.paymentTerms],
    ["packagingDetails", info.packagingDetails],
    ["fobPort", info.fobPort],
    ["certifications", info.certifications],
    ["mainExportMarkets", info.mainExportMarkets],
    ["mainDomesticMarket", info.mainDomesticMarket],
    ["samplePolicy", info.samplePolicy],
    ["sampleAvailable", info.sampleAvailable],
    ["packageDimensions", shop.packageDimensions],
  ];
  const filled = items.filter(([key, value]) => isMeaningfulValue(value, key)).length;
  return { filled, expected: 4 };
}

export function getProductCompleteness(product = {}) {
  const images = product.images || [];
  const basics = [
    Boolean(String(product.name || "").trim()),
    Boolean(product.category),
    Boolean(product.subCategory),
    images.length > 0,
    String(product.description || "").trim().length >= 20,
    Boolean(product.city && product.state),
    Number(product.price) > 0,
  ];
  const spec = countFilledSpecs(product);
  const trade = countFilledTrade(product);
  const basicDone = basics.filter(Boolean).length;
  const specDone = Math.min(spec.filled, spec.expected);
  const tradeDone = Math.min(trade.filled, trade.expected);
  const done = basicDone + specDone + tradeDone;
  const total = basics.length + spec.expected + trade.expected;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  let strength = "Low";
  if (percent >= 80) strength = "High";
  else if (percent >= 50) strength = "Medium";
  return { percent, strength, done, total };
}

export function getProductDetailSections(product = {}) {
  const specs = product.specifications || {};
  const info = product.tradeInformation || {};
  const shop = product.tradeShopping || {};
  const profile = getSpecProfile(product.category?.name, product.subCategory?.name);
  const specRows = [];
  const seen = new Set();

  const addSpec = (label, value, unit, key = "") => {
    if (!label || !isMeaningfulValue(value, key || label)) return;
    const id = String(label).trim().toLowerCase();
    if (seen.has(id)) return;
    if (key === "productType" && isAutoProductType(product, value)) return;
    seen.add(id);
    specRows.push({ label, value: formatDisplayValue(value, unit) });
  };

  (profile.fields || []).forEach((field) => {
    addSpec(field.label, specs[field.key], specs[field.unitKey], field.key);
  });
  Object.entries(SPEC_LABELS).forEach(([key, label]) => {
    addSpec(label, specs[key], specs[MEASURE_UNITS[key]], key);
  });
  (Array.isArray(specs.customSpecs) ? specs.customSpecs : []).forEach((row) => {
    addSpec(row?.label, row?.value, "", row?.label);
  });

  const tradeRows = [];
  const addTrade = (label, value, key) => {
    if (!isMeaningfulValue(value, key)) return;
    tradeRows.push({ label, value: formatDisplayValue(value) });
  };
  addTrade("Brand", shop.brandName, "brandName");
  addTrade("GST", shop.gst === 0 || shop.gst ? `${shop.gst}%` : "", "gst");
  addTrade("Selling Price Type", shop.sellingPriceType, "sellingPriceType");
  addTrade("Selling Price", shop.fixedSellingPrice, "fixedSellingPrice");
  addTrade("Pack Size", shop.packSize, "packSize");
  addTrade("Min Ordered Packs", shop.minOrderedPacks, "minOrderedPacks");
  addTrade("Stock", shop.stockQuantity ?? product.stockQuantity, "stockQuantity");
  addTrade("Supply Ability", info.supplyAbility, "supplyAbility");
  addTrade("Delivery Time", info.deliveryTime, "deliveryTime");
  addTrade("FOB Port", info.fobPort, "fobPort");
  addTrade("Sample Policy", info.samplePolicy, "samplePolicy");
  addTrade("Sample Available", info.sampleAvailable, "sampleAvailable");
  addTrade("Payment Terms", info.paymentTerms, "paymentTerms");
  addTrade("Packaging Details", info.packagingDetails, "packagingDetails");
  addTrade("Certifications", info.certifications, "certifications");
  addTrade("Export Markets", info.mainExportMarkets, "mainExportMarkets");
  addTrade("Domestic Market", info.mainDomesticMarket, "mainDomesticMarket");
  addTrade("Shipping Type", shop.shippingType, "shippingType");
  addTrade("Returnable", shop.isReturnable, "isReturnable");
  const dim = shop.packageDimensions || {};
  if (
    isMeaningfulValue(dim.length, "length") ||
    isMeaningfulValue(dim.width, "width") ||
    isMeaningfulValue(dim.height, "height")
  ) {
    const parts = [dim.length, dim.width, dim.height].filter((n) => n !== null && n !== undefined && n !== "");
    tradeRows.push({
      label: "Package Dimensions",
      value: `${parts.join(" × ")}${dim.unit ? ` ${dim.unit}` : ""}`,
    });
  }
  return { specRows, tradeRows };
}

function yesNo(value, fallback = "") {
  if (value === true || value === "Yes" || value === "yes") return "Yes";
  if (value === false || value === "No" || value === "no") return "No";
  return fallback;
}

export function hydrateProductForForm(apiProduct, blank) {
  if (!apiProduct || !blank) return blank;
  const markets = apiProduct.tradeInformation?.mainExportMarkets;
  const images = (apiProduct.images || [])
    .map((img) => (typeof img === "string" ? img : img?.url))
    .filter(Boolean);
  const countryRaw = String(apiProduct.country || "");
  return {
    ...blank,
    ...apiProduct,
    _id: apiProduct._id,
    category: apiProduct.category?._id || apiProduct.category || "",
    subCategory: apiProduct.subCategory?._id || apiProduct.subCategory || "",
    country: countryRaw.length <= 3 ? countryRaw.toUpperCase() : countryRaw,
    images,
    price: apiProduct.price ?? "",
    minimumOrderQuantity: apiProduct.minimumOrderQuantity ?? "",
    specifications: {
      ...blank.specifications,
      ...(apiProduct.specifications || {}),
      foldable: yesNo(apiProduct.specifications?.foldable, ""),
      customSpecs: mergeCustomSpecsForEdit(
        apiProduct.specifications?.customSpecs,
        apiProduct.category?.name,
        apiProduct.subCategory?.name
      ),
    },
    tradeInformation: {
      ...blank.tradeInformation,
      ...(apiProduct.tradeInformation || {}),
      mainExportMarkets: Array.isArray(markets) ? markets.join(", ") : markets || "",
      sampleAvailable: yesNo(apiProduct.tradeInformation?.sampleAvailable, "No"),
    },
    tradeShopping: {
      ...blank.tradeShopping,
      ...(apiProduct.tradeShopping || {}),
      isReturnable: yesNo(apiProduct.tradeShopping?.isReturnable, ""),
      slabPricing:
        Array.isArray(apiProduct.tradeShopping?.slabPricing) &&
        apiProduct.tradeShopping.slabPricing.length
          ? apiProduct.tradeShopping.slabPricing
          : blank.tradeShopping.slabPricing,
      packageDimensions: {
        ...blank.tradeShopping.packageDimensions,
        ...(apiProduct.tradeShopping?.packageDimensions || {}),
      },
    },
  };
}
