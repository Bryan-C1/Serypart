// src/features/Auth/components/SubmitButton.jsx
export function SubmitButton({ children, ...props }) {
  return (
    <button
      type="submit"
      className="w-full rounded-md bg-[#2563eb] py-[11px] text-[13px] font-semibold text-white shadow-[0_5px_12px_rgba(37,99,235,0.20)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-70"
      {...props}
    >
      {children}
    </button>
  );
}