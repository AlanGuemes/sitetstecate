import { normalizeSearch } from "./utils"
import { searchableInternalLinks } from "./site-config"

export type SearchableItem = {
  title: string
  description: string
  url: string
  type: string
  date?: string
  ambito?: string
  subsection?: string
  subsubsection?: string
}

export async function getHomeStatistics() {
  try {
    const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "")

    if (!apiBaseUrl) {
      throw new Error("API_BASE_URL is not configured")
    }

    const response = await fetch(`${apiBaseUrl}/api/summary`, {
      next: { revalidate: 300 }
    })

    if (!response.ok) {
      throw new Error(`Summary request failed with status ${response.status}`)
    }

    const result = await response.json() as {
      data?: {
        documentos?: number
        dependencias?: number
        ultimaActualizacion?: {
          mes?: string
          año?: number
        } | null
      }
    }

    return {
      documentos: result.data?.documentos ?? 0,
      dependencias: result.data?.dependencias ?? 0,
      ultimaActualizacion: result.data?.ultimaActualizacion ?? null
    }
  } catch (error) {
    console.error("Error fetching home statistics:", error)
    return {
      documentos: 0,
      dependencias: 0,
      ultimaActualizacion: null
    }
  }
}

export async function getDocumentSearchResults(query: string): Promise<SearchableItem[]> {
  const normalizedQuery = query.trim()

  if (normalizedQuery.length < 1) {
    return []
  }

  try {
    const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "")

    if (!apiBaseUrl) {
      throw new Error("API_BASE_URL is not configured")
    }

    const response = await fetch(
      `${apiBaseUrl}/api/documents/search?q=${encodeURIComponent(normalizedQuery)}`,
      { next: { revalidate: 60 } }
    )

    if (!response.ok) {
      throw new Error(`Document search failed with status ${response.status}`)
    }

    const result = await response.json() as {
      data?: Array<{
        title?: string
        category?: string
        subseccion_name?: string
        subsubseccion_name?: string
        url?: string
      }>
    }

    const documents = (result.data ?? []).map(document => ({
      title: document.title?.trim() || "Documento sin título",
      description: [document.subseccion_name, document.subsubseccion_name]
        .filter(Boolean)
        .join(" · ") || "Documento de transparencia",
      url: document.url || "#",
      type: document.category === "documento" ? "Documento" : document.category || "Documento",
      subsection: document.subseccion_name,
      subsubsection: document.subsubseccion_name
    }))

    const normalizedSearch = normalizeSearch(normalizedQuery)
    const internalLinks = searchableInternalLinks.filter(item =>
      normalizeSearch(item.title).includes(normalizedSearch) ||
      normalizeSearch(item.description).includes(normalizedSearch) ||
      normalizeSearch(item.type).includes(normalizedSearch)
    )

    return [...internalLinks, ...documents]
  } catch (error) {
    console.error("Error searching documents:", error)
    return []
  }
}

export async function getContactoPrincipal() {
  try {
    const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "")

    if (!apiBaseUrl) {
      throw new Error("API_BASE_URL is not configured")
    }

    const response = await fetch(`${apiBaseUrl}/api/contact`, {
      next: { revalidate: 300 }
    })

    if (!response.ok) {
      throw new Error(`Contact request failed with status ${response.status}`)
    }

    const result = await response.json() as {
      data?: {
        titular?: string
        cargo?: string
        dependencia?: string
        correo?: string
        domicilio?: string
        telefono?: string
        horario?: string
        plataforma?: string
        actualizacion?: string
      } | null
    }

    if (!result.data) {
      return null
    }

    return {
      titular: result.data.titular || "No disponible",
      cargo: result.data.cargo || "No disponible",
      dependencia: result.data.dependencia || "No disponible",
      correo: result.data.correo || "No disponible",
      domicilio: result.data.domicilio || "No disponible",
      telefono: result.data.telefono || "No disponible",
      horario: result.data.horario || "No disponible",
      plataforma: result.data.plataforma || "No disponible",
      actualizacion: result.data.actualizacion || "No disponible"
    }
  } catch (error) {
    console.error("Error fetching contacto principal:", error)
    return null
  }
}

type DependencyType = "municipal" | "paramunicipal"

export async function getDependencias(type: DependencyType = "municipal") {
  try {
    const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "")

    if (!apiBaseUrl) {
      throw new Error("API_BASE_URL is not configured")
    }

    const response = await fetch(`${apiBaseUrl}/api/dependencies?type=${type}`, {
      next: { revalidate: 300 }
    })

    if (!response.ok) {
      throw new Error(`Dependencies request failed with status ${response.status}`)
    }

    const result = await response.json() as {
      data?: Array<{
        id?: number
        nombre: string
        titular?: string | null
        email?: string | null
        phone?: string | null
        address?: string | null
        isParamunicipal?: boolean
        areas?: Array<{ nombre?: string | null }>
        funciones?: Array<{ descripcion?: string | null }>
      }>
    }

    return (result.data ?? []).map(dependency => ({
      ...dependency,
      titular: dependency.titular || "No designado",
      direccion: dependency.address || "No disponible",
      telefono: dependency.phone || "No disponible",
      correo: dependency.email || "No disponible",
      areas: (dependency.areas ?? [])
        .map(area => area.nombre)
        .filter((nombre): nombre is string => Boolean(nombre)),
      funciones: (dependency.funciones ?? [])
        .map(funcion => funcion.descripcion)
        .filter((descripcion): descripcion is string => Boolean(descripcion))
    }))
  } catch (error) {
    console.error("Error fetching dependencias:", error)
    return []
  }
}

export async function getContactos() {
  try {
    return await getDependencias("municipal")
  } catch (error) {
    console.error("Error fetching contactos:", error)
    return []
  }
}

export async function getContactosParamunicipales() {
  try {
    return await getDependencias("paramunicipal")
  } catch (error) {
    console.error("Error fetching contactos paramunicipales:", error)
    return []
  }
}

export type DocumentCatalogItem = {
  id: number
  nombre: string
  subsubsecciones: Array<{ id: number; nombre: string }>
}

type SectionDocumentFilters = {
  year?: number
  trimestre?: number
}

export async function getDocumentCatalog(section: string): Promise<DocumentCatalogItem[]> {
  try {
    const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "")

    if (!apiBaseUrl) {
      throw new Error("API_BASE_URL is not configured")
    }

    const response = await fetch(
      `${apiBaseUrl}/api/documents?section=${encodeURIComponent(section)}&catalog=true`,
      { next: { revalidate: 300 } }
    )

    if (!response.ok) {
      throw new Error(`Document catalog request failed with status ${response.status}`)
    }

    const result = await response.json() as { data?: DocumentCatalogItem[] }
    return result.data ?? []
  } catch (error) {
    console.error("Error fetching document catalog:", error)
    return []
  }
}

export async function getSectionDocuments(section: string, filters: SectionDocumentFilters = {}) {
  try {
    const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "")

    if (!apiBaseUrl) {
      throw new Error("API_BASE_URL is not configured")
    }

    const params = new URLSearchParams({ section })
    if (filters.year) params.set("year", String(filters.year))
    if (filters.trimestre) params.set("trimestre", String(filters.trimestre))

    const response = await fetch(`${apiBaseUrl}/api/documents?${params.toString()}`, {
      next: { revalidate: 60 }
    })

    if (!response.ok) {
      throw new Error(`Section documents request failed with status ${response.status}`)
    }

    const result = await response.json() as {
      data?: Array<{
        id: number
        category?: string
        title: string
        description?: string | null
        url: string
        date?: string | null
        trimestre?: number | null
        type?: string
        ambito?: string
        section?: string
        subseccionId?: number | null
        subsubseccionId?: number | null
      }>
    }

    return (result.data ?? []).map(document => ({
      ...document,
      description: document.description || undefined,
      date: document.date || undefined,
      trimestre: document.trimestre || undefined
    }))
  } catch (error) {
    console.error("Error fetching section documents:", error)
    return []
  }
}

export async function getEnlacesExternos() {
  try {
    const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "")

    if (!apiBaseUrl) {
      throw new Error("API_BASE_URL is not configured")
    }

    const response = await fetch(`${apiBaseUrl}/api/external-links`, {
      next: { revalidate: 300 }
    })

    if (!response.ok) {
      throw new Error(`External links request failed with status ${response.status}`)
    }

    const result = await response.json() as {
      data?: Array<{
        id?: number
        titulo?: string
        descripcion?: string | null
        url?: string
        createdAt?: string
        updatedAt?: string
      }>
    }

    return (result.data ?? []).map(link => ({
      id: link.id,
      titulo: link.titulo || "Enlace externo",
      descripcion: link.descripcion || undefined,
      url: link.url || "#",
      createdAt: link.createdAt ? new Date(link.createdAt) : new Date(0),
      updatedAt: link.updatedAt ? new Date(link.updatedAt) : new Date(0)
    }))
  } catch (error) {
    console.error("Error fetching enlaces externos:", error)
    return []
  }
}

