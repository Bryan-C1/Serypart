// src/features/Auth/components/TextField.jsx
export function TextField({
  label,
  icon: Icon,
  hint,
  rightSlot,
  wrapperClassName = "",
  placeholderClassName = "",
  id,
  ...inputProps
}) {
  return (
    <div className={wrapperClassName}>
      <label htmlFor={id} className="mb-2 block text-[12px] font-semibold text-[#1f2937]">
        {label}
      </label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748b]" />}
        <input
          id={id}
          className={`w-full ${Icon ? "pl-10" : "pl-3"} ${rightSlot ? "pr-10" : "pr-3"} rounded-md border border-[#d9e0e7] bg-white py-[10px] text-[13px] font-normal text-[#17202a] placeholder:text-[#64748b] shadow-[0_1px_2px_rgba(18,59,93,0.04)] outline-none transition-all duration-200 focus:border-[#2563eb] focus:ring-2 focus:ring-[#dbeafe] ${placeholderClassName}`}
          {...inputProps}
        />
        {rightSlot}
      </div>
      {hint && <p className="mt-2 text-xs text-[#6b7280]">{hint}</p>}
    </div>
  );
}