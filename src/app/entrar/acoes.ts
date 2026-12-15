"use server";

import { redirect } from "next/navigation";
import { criarSupabaseServidor } from "@/lib/supabase/server";

export type EstadoLogin = { erro?: string; email?: string };

export async function entrar(_anterior: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const email = String(form.get("email") ?? "").trim();
  const senha = String(form.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha e-mail e senha.", email };

  const supabase = await criarSupabaseServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) {
    // Aparece nos logs da Vercel (Functions/Logs): é onde se descobre o motivo real.
    console.error("[entrar] Supabase recusou o login:", error.status, error.code, error.message);
    return { erro: mensagemDeErro(error.code, error.status), email };
  }
  redirect("/");
}

export async function sair() {
  const supabase = await criarSupabaseServidor();
  await supabase.auth.signOut();
  redirect("/entrar");
}

function mensagemDeErro(codigo: string | undefined, status: number | undefined): string {
  switch (codigo) {
    case "invalid_credentials":
      return "E-mail ou senha incorretos.";
    case "email_not_confirmed":
      return "Este e-mail ainda não foi confirmado. Abra o link que chegou no e-mail.";
    case "user_banned":
      return "Este acesso foi bloqueado. Fale com o dono do ginásio.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
  }
  // Sem resposta do Supabase (fora do ar ou projeto pausado) ou erro do lado dele.
  if (!status || status >= 500) return "O serviço de login não respondeu. Tente de novo em alguns minutos.";
  return "Não foi possível entrar agora. Tente de novo em instantes.";
}
