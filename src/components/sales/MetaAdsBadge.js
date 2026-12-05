import { isMetaSheetLead, metaPlatformLabel } from "@/lib/salesLeadSource";

export default function MetaAdsBadge({ lead, className = "" }) {
  if (!isMetaSheetLead(lead)) return null;
  const platform = metaPlatformLabel(lead.platform);
  return (
    <span
      title="This lead came from Meta / ads Google Sheet"
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-fuchsia-600 text-white ${className}`}
    >
      Meta Ads
      {platform ? (
        <span className="bg-white/20 px-1 rounded">{platform}</span>
      ) : null}
    </span>
  );
}
