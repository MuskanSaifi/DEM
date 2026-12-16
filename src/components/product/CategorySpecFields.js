"use client";

const inputClass =
  "w-full px-3 py-2.5 bg-white outline-none border border-gray-200 focus:border-[#6D4AAE] focus:ring-2 focus:ring-[#6D4AAE]/15 shadow-sm rounded-xl text-sm text-gray-800 placeholder:text-gray-400";

export default function CategorySpecFields({
  profile,
  specs,
  onChange,
  customSpecs,
  onCustomChange,
  onAddCustom,
  onRemoveCustom,
  categoryLabel,
}) {
  if (!profile) return null;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{profile.title}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{profile.hint}</p>
        </div>
        {categoryLabel ? (
          <span className="inline-flex items-center rounded-full bg-[#6D4AAE]/10 text-[#6D4AAE] text-xs font-semibold px-3 py-1">
            {categoryLabel}
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {profile.fields.map((field) => {
          const value = specs?.[field.key] ?? "";
          if (field.type === "measure") {
            const unitValue = specs?.[field.unitKey] ?? "";
            return (
              <label key={field.key} className="block">
                <span className="block text-sm font-medium text-gray-700 mb-1.5">
                  {field.label}{" "}
                  <span className="text-gray-400 font-normal">optional</span>
                </span>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    name={field.key}
                    value={value}
                    placeholder={field.placeholder}
                    onChange={onChange}
                    className={inputClass}
                  />
                  <select
                    name={field.unitKey}
                    value={unitValue}
                    onChange={onChange}
                    className="w-32 shrink-0 px-2 py-2.5 bg-white border border-gray-200 rounded-xl text-sm"
                  >
                    <option value="">Unit</option>
                    {field.units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
            );
          }

          if (field.type === "select") {
            return (
              <label key={field.key} className="block">
                <span className="block text-sm font-medium text-gray-700 mb-1.5">
                  {field.label}
                </span>
                <select
                  name={field.key}
                  value={value}
                  onChange={onChange}
                  className={inputClass}
                >
                  {(field.options || [""]).map((opt) => (
                    <option key={opt || "empty"} value={opt}>
                      {opt || "Select"}
                    </option>
                  ))}
                </select>
              </label>
            );
          }

          return (
            <label key={field.key} className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1.5">
                {field.label}{" "}
                <span className="text-gray-400 font-normal">optional</span>
              </span>
              <input
                type="text"
                name={field.key}
                value={value}
                placeholder={field.placeholder}
                onChange={onChange}
                className={inputClass}
              />
            </label>
          );
        })}
      </div>

      <div className="mt-8 pt-6 border-t border-gray-100">
        <h4 className="text-sm font-semibold text-gray-900">Extra specs for this category</h4>
        <p className="text-xs text-gray-500 mb-3">
          Suggested for {categoryLabel || "your product"}. Fill only what you have.
        </p>
        {(customSpecs || []).map((row, index) => (
          <div key={index} className="flex items-center gap-2 mb-2">
            <input
              type="text"
              className="min-w-0 flex-1 px-3 py-2.5 bg-white outline-none border border-gray-200 focus:border-[#6D4AAE] focus:ring-2 focus:ring-[#6D4AAE]/15 shadow-sm rounded-xl text-sm text-gray-800 placeholder:text-gray-400"
              placeholder="Spec name"
              value={row.label}
              onChange={(e) => onCustomChange(index, "label", e.target.value)}
            />
            <input
              type="text"
              className="min-w-0 flex-1 px-3 py-2.5 bg-white outline-none border border-gray-200 focus:border-[#6D4AAE] focus:ring-2 focus:ring-[#6D4AAE]/15 shadow-sm rounded-xl text-sm text-gray-800 placeholder:text-gray-400"
              placeholder="Value"
              value={row.value}
              onChange={(e) => onCustomChange(index, "value", e.target.value)}
            />
            <button
              type="button"
              onClick={() => onRemoveCustom(index)}
              className="shrink-0 w-10 h-10 rounded-xl text-red-500 hover:bg-red-50"
              aria-label="Remove spec"
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onAddCustom("")}
          className="mt-1 text-sm font-semibold text-[#6D4AAE] hover:underline"
        >
          + Add another spec
        </button>
      </div>
    </div>
  );
}
