"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

export default function PaymentSuccessPage() {
  const router = useRouter()
  const [status, setStatus] = useState<"waiting" | "active" | "error">(
    "waiting"
  )

  useEffect(() => {
    let interval: NodeJS.Timeout

    async function checkSubscription() {
      try {
        const res = await fetch("/api/me", {
          credentials: "include",
        })

        if (!res.ok) {
          throw new Error("Erro ao buscar dados do usuário")
        }

        const data = await res.json()

        if (data.subscription?.status === "ACTIVE") {
          setStatus("active")

          // pequeno delay só para UX
          setTimeout(() => {
            router.push("/dashboard")
          }, 1500)
        }
      } catch (err) {
        console.error(err)
        setStatus("error")
      }
    }

    // checa imediatamente
    checkSubscription()

    // depois checa a cada 3 segundos
    interval = setInterval(checkSubscription, 3000)

    return () => clearInterval(interval)
  }, [router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow">
        {status === "waiting" && (
          <>
            <h1 className="mb-4 text-2xl font-semibold text-gray-900">
              Pagamento confirmado 🎉
            </h1>
            <p className="text-gray-600">
              Estamos ativando seu plano.
              <br />
              Isso pode levar alguns segundos…
            </p>

            <div className="mt-6 flex justify-center">
              <span className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
            </div>
          </>
        )}

        {status === "active" && (
          <>
            <h1 className="mb-4 text-2xl font-semibold text-green-600">
              Plano ativado com sucesso ✅
            </h1>
            <p className="text-gray-600">
              Você será redirecionado para o dashboard.
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <h1 className="mb-4 text-2xl font-semibold text-red-600">
              Ops! Algo deu errado 😕
            </h1>
            <p className="mb-6 text-gray-600">
              Não conseguimos verificar seu pagamento agora.
              <br />
              Tente novamente em instantes.
            </p>

            <button
              onClick={() => router.push("/dashboard/planos")}
              className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
            >
              Voltar para os planos
            </button>
          </>
        )}
      </div>
    </div>
  )
}
