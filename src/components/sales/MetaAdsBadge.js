import { isMetaSheetLead, metaPlatformLabel } from "@/lib/salesLeadSource";

export default function MetaAdsBadge({ lead, className = "" }) {
  if (!isMetaSheetLead(lead)) return null;
  const platform = metaPlatformLabel(lead.platform);
  return (
    <span
      title="Meta Leads — Google Sheet se aaya data"
      className={`inline-flex items-center gap-1 px-1.5 py-0 rounded-full text-[9px] font-bold uppercase tracking-wide bg-fuchsia-600 text-white whitespace-nowrap ${className}`}
    >
      Meta Leads
      {platform ? (
        <span className="bg-white/20 px-1 rounded">{platform}</span>
      ) : null}
    </span>
  );
}
