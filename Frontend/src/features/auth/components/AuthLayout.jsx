// src/features/Auth/components/AuthLayout.jsx
import { AuthLogo } from "./AuthLogo";
import { useEffect } from "react";

export function AuthLayout({ children, aside, maxWidth = "max-w-[26.5rem]", alignContentTop = false }) {
  useEffect(() => {
    const previousTheme = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = "light";
    return () => {
      if (previousTheme) document.documentElement.dataset.theme = previousTheme;
      else delete document.documentElement.dataset.theme;
    };
  }, []);

  return (
    <div data-auth-page="true" className="min-h-screen bg-[#f2f2f2] font-[Inter,'Segoe_UI',Arial,sans-serif]">
      <div className="flex min-h-screen overflow-hidden bg-[#f1f1f1]">
        <div className={`flex min-h-screen w-full justify-center px-6 py-8 sm:px-10 lg:w-[50%] lg:px-[48px] xl:px-[56px] ${alignContentTop ? "items-start" : "items-center"}`}>
          <div className={`w-full ${maxWidth}`}>
            <AuthLogo />
            {children}
          </div>
        </div>
        <div className="hidden min-h-screen lg:block lg:w-[50%]">{aside}</div>
      </div>
    </div>
  );
}