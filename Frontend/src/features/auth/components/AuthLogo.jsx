// src/features/Auth/components/AuthLogo.jsx
import logoLight from "../../../assets/LogoSeryP.png";
import logoDark from "../../../assets/LogoSeryN.png";

export function AuthLogo() {
  return (
    <div className="mb-6 flex items-center gap-2.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center">
        <img src={logoLight} alt="SeryPart" className="h-10 w-10 object-contain dark:hidden" />
        <img src={logoDark} alt="SeryPart" className="hidden h-10 w-10 object-contain dark:block" />
      </div>
      <div>
        <h1 className="text-lg font-black leading-tight tracking-[-0.03em] text-[#111827]">SeryPart</h1>
        <p className="mt-0.5 text-[10px] font-medium text-[#4b5563]">Taller Mecánico</p>
      </div>
    </div>
  );
}