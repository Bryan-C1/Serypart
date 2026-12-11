// src/features/Auth/pages/RecuperarPassword.jsx
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import { AuthLayout } from "../components/AuthLayout";
import { AuthHeading } from "../components/AuthHeading";
import { TextField } from "../components/TextField";
import { PasswordField } from "../components/PasswordField";
import { SubmitButton } from "../components/SubmitButton";
import { apiRequest } from "../../../shared/services/api";

export default function RecuperarPassword() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || "");
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const sendCode = async () => {
    setError("");
    setSubmitting(true);
    try {
      await apiRequest("/auth/forgot-password", {
        method: "POST",
        authenticated: false,
        body: { email },
      });
      setCodeSent(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!codeSent) {
      await sendCode();
      return;
    }

    setError("");
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        authenticated: false,
        body: { email, code, password },
      });
      setSuccess(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <AuthHeading
        title={success ? "Contraseña actualizada" : "Recuperar Contraseña"}
        subtitle={success
          ? "Tu contraseña se cambió correctamente."
          : codeSent
            ? `Ingresa el código enviado a ${email} y crea tu nueva contraseña.`
            : "Ingresa tu correo electrónico y te enviaremos un código de verificación."}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <TextField
          id="email"
          type="email"
          label="Correo Electrónico"
          icon={Mail}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="correo@ejemplo.com"
          hint='Incluye un signo "@"'
          readOnly={codeSent || success}
          required
        />
        {codeSent && !success && (
          <>
            <TextField
              id="code"
              type="text"
              label="Código de verificación"
              icon={KeyRound}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              placeholder="000000"
              autoComplete="one-time-code"
              required
            />
            <PasswordField
              id="new-password"
              label="Nueva contraseña"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
            <PasswordField
              id="confirm-password"
              label="Confirmar nueva contraseña"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {success ? (
          <Link
            to="/login"
            className="block w-full rounded-md bg-[#2563eb] py-[11px] text-center text-[13px] font-semibold text-white hover:bg-[#1d4ed8]"
          >
            Ir a iniciar sesión
          </Link>
        ) : (
          <SubmitButton disabled={submitting}>
            {submitting
              ? codeSent ? "Actualizando..." : "Enviando código..."
              : codeSent ? "Cambiar contraseña" : "Enviar código de recuperación"}
          </SubmitButton>
        )}
      </form>

      {codeSent && !success && (
        <div className="mt-4 flex justify-center gap-4 text-sm">
          <button
            type="button"
            onClick={sendCode}
            disabled={submitting}
            className="text-muted-foreground hover:text-foreground disabled:opacity-70"
          >
            Enviar otro código
          </button>
          <button
            type="button"
            onClick={() => {
              setCodeSent(false);
              setCode("");
              setError("");
            }}
            disabled={submitting}
            className="text-muted-foreground hover:text-foreground disabled:opacity-70"
          >
            Cambiar correo
          </button>
        </div>
      )}

      <div className="mt-6">
        <Link
          to="/login"
          className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al Inicio de Sesión
        </Link>
      </div>

      <div className="mt-8 pt-6 border-t border-border text-center">
        <p className="text-sm text-muted-foreground">
          ¿No tienes cuenta?{" "}
          <Link to="/registro" className="text-auth-primary hover:underline font-medium">
            Regístrate aquí
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}