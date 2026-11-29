import EstructuraClientPage from "./client-page"
import {
  getContactos,
  getContactosParamunicipales,
  getDocumentCatalog,
  getSectionDocuments
} from "@/lib/db-data"

export const dynamic = "force-dynamic";

export default async function EstructuraPage({ searchParams }: { searchParams: Promise<{ year?: string; trimestre?: string }> }) {
  const { year, trimestre } = await searchParams
  const yearFilter = year ? Number(year) : undefined
  const trimestreFilter = trimestre ? Number(trimestre) : undefined
  const [contactos, contactosParamunicipales, catalog, rawDocuments] = await Promise.all([
    getContactos(),
    getContactosParamunicipales(),
    getDocumentCatalog("Estructura"),
    getSectionDocuments("Estructura", { year: yearFilter, trimestre: trimestreFilter })
  ])

  const subsections = new Map(catalog.map(item => [item.id, item.nombre]))
  const subsubsections = new Map(
    catalog.flatMap(item => item.subsubsecciones.map(subsection => [subsection.id, subsection.nombre] as const))
  )
  const estructuraDocs = rawDocuments.map(document => ({
    ...document,
    subsection: document.subseccionId ? subsections.get(document.subseccionId) || "OTROS" : "OTROS",
    subsubsection: document.subsubseccionId ? subsubsections.get(document.subsubseccionId) || "General" : "General"
  }))
  
  const nominas = estructuraDocs.filter(d => d.subsection === "NOMINAS")
  const organigramas = estructuraDocs.filter(d => d.subsection === "ORGANIGRAMAS")
  const curriculums = estructuraDocs.filter(d => d.subsection === "CURRICULUMS")
  const otrosDocs = estructuraDocs.filter(d => !["NOMINAS", "ORGANIGRAMAS", "CURRICULUMS"].includes(d.subsection || ""))

  return (
    <EstructuraClientPage 
      contactos={contactos} 
      contactosParamunicipales={contactosParamunicipales}
      nominas={nominas}
      organigramas={organigramas}
      curriculums={curriculums}
      otrosDocs={otrosDocs}
    />
  )
}
