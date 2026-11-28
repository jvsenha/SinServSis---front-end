import React, { useEffect, useState } from "react";
import InputForm from "../components/InputForm";
import { ButtonCustom } from "../components/Button";
import { useNavigate } from "react-router-dom";
import { login } from "../services/auth";
import { AUTH_TOKEN_STORAGE_KEY } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível realizar o login. Tente novamente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };



  return (
    <main className="flex flex-col md:flex-row min-h-screen">
      <section
        className="relative flex flex-col w-full md:w-1/2 lg:w-5/12 bg-white px-8 md:px-16 lg:px-24 py-8 md:py-12 transition-all duration-350 z-20 shadow-[10px_0_25px_rgba(0,0,0,0.2)]"
       
      >
        <div>
          <a
            onClick={() => navigate("/")}
            className="cursor-pointer text-3xl md:text-5xl font-bold"
          >
            SindServSis
          </a>
        </div>

        <div className="flex flex-col justify-center flex-1 w-full mt-10 md:mt-0">
          <form
            onSubmit={handleLogin}
            className="flex flex-col w-full max-w-sm gap-5"
          >
            <h2 className="text-4xl font-bold mb-4 text-left">Login</h2>

            <InputForm
              placeholder="Email"
              type="email"
              value={email}
              onChange={(value: string) => setEmail(value)}
            />

            <InputForm
              placeholder="Senha"
              type="password"
              value={password}
              onChange={(value: string) => setPassword(value)}
            />

            {error && (
              <p className="text-sm text-red-600" role="alert">
                {error}
              </p>
            )}

            <ButtonCustom
              type="submit"
              className="w-full mt-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Entrando..." : "Entrar"}
            </ButtonCustom>

            <a
              onClick={() => navigate("/forgot-password")}
              className="cursor-pointer text-sm text-gray-600 hover:text-black transition-colors text-left"
            >
              Esqueceu a senha?
            </a>
          </form>
        </div>
        <a
          onClick={() => navigate("/filiacao")}
          className="cursor-pointer text-xl text-gray-600 hover:text-black transition-colors text-left font-extrabold"
        >
          Não tem uma conta? Cadastre-se
        </a>
      </section>

      {/* Lado Direito - Amarelo (Cadastro) */}
      <section className="relative flex flex-col items-center justify-center w-full md:w-1/2 lg:w-7/12 bg-(--bg-second-2) p-12 min-h-75 md:min-h-screen transition-all duration-350"></section>
    </main>
  );
}
