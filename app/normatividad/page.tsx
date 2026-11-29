import { getDocumentCatalog, getEnlacesExternos, getSectionDocuments } from "@/lib/db-data"
import NormatividadClientPage from "./client-page"

export const dynamic = "force-dynamic";

export default async function NormatividadPage({ searchParams }: { searchParams: Promise<{ year?: string; trimestre?: string }> }) {
  const { year, trimestre } = await searchParams
  const yearFilter = year ? Number(year) : undefined
  const trimestreFilter = trimestre ? Number(trimestre) : undefined
  const [catalog, rawDocuments, enlacesExternos] = await Promise.all([
    getDocumentCatalog("Normatividad"),
    getSectionDocuments("Normatividad", { year: yearFilter, trimestre: trimestreFilter }),
    getEnlacesExternos()
  ])

  const subsections = new Map(catalog.map(item => [item.id, item.nombre]))
  const subsubsections = new Map(
    catalog.flatMap(item => item.subsubsecciones.map(subsection => [subsection.id, subsection.nombre] as const))
  )
  const documentos = rawDocuments.map(document => ({
    ...document,
    subseccion: document.subseccionId
      ? { nombre: subsections.get(document.subseccionId) || "OTROS" }
      : undefined,
    subsubseccion: document.subsubseccionId
      ? { nombre: subsubsections.get(document.subsubseccionId) || "General" }
      : undefined
  }))

  return <NormatividadClientPage documentos={documentos} enlacesExternos={enlacesExternos} />
}
