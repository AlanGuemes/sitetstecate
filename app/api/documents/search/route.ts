import { NextRequest, NextResponse } from "next/server"

const MAX_QUERY_LENGTH = 100
const REQUEST_TIMEOUT_MS = 5000

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? ""

  if (query.length < 1 || query.length > MAX_QUERY_LENGTH) {
    return NextResponse.json(
      { error: "El parámetro q debe tener entre 1 y 100 caracteres" },
      { status: 400 }
    )
  }

  const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "")

  if (!apiBaseUrl) {
    return NextResponse.json(
      { error: "La API no está configurada" },
      { status: 500 }
    )
  }

  try {
    const response = await fetch(
      `${apiBaseUrl}/api/documents/search?q=${encodeURIComponent(query)}`,
      {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        next: { revalidate: 60 }
      }
    )

    if (!response.ok) {
      return NextResponse.json(
        { error: "No fue posible consultar los documentos" },
        { status: response.status >= 500 ? 502 : response.status }
      )
    }

    const data = await response.json()

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300"
      }
    })
  } catch {
    return NextResponse.json(
      { error: "El servicio de documentos no está disponible" },
      { status: 504 }
    )
  }
}
