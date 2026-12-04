// src/features/Auth/components/AuthHeading.jsx
export function AuthHeading({ title, subtitle }) {
  return (
    <div className="mb-7">
      <h2 className="text-[26px] font-bold leading-[1.1] tracking-[-0.035em] text-[#111827]">{title}</h2>
      {subtitle && <p className="mt-2 text-[12px] font-normal text-[#6b7280]">{subtitle}</p>}
    </div>
  );
}