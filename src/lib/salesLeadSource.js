export const LEAD_SOURCE = {
  MANUAL: "manual",
  BULK_IMPORT: "bulk_import",
  META_SHEET: "meta_sheet",
  WEBSITE_SELLER: "website_seller",
};

export function isMetaSheetLead(lead) {
  return lead?.source === LEAD_SOURCE.META_SHEET;
}

export function isWebsiteSellerLead(lead) {
  return lead?.source === LEAD_SOURCE.WEBSITE_SELLER;
}

export function metaPlatformLabel(platform) {
  const p = String(platform || "").trim().toLowerCase();
  if (!p) return "";
  if (p === "ig" || p === "instagram" || p === "insta") return "IG";
  if (p === "fb" || p === "facebook") return "FB";
  if (p === "google" || p === "gads" || p === "google ads") return "Google";
  return String(platform).trim().toUpperCase();
}
