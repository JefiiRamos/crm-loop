import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * Obtém o usuário Team autenticado no servidor
 * @returns O objeto Team do usuário autenticado ou null se não estiver autenticado
 */
export async function getServerAuth() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return null;
    }

    // Buscar o usuário Team no banco pelo email
    const team = await prisma.team.findUnique({
      where: { email: session.user.email },
    });

    return team;
  } catch (error) {
    console.error("Erro ao obter autenticação do servidor:", error);
    return null;
  }
}

