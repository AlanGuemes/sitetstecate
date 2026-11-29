import BusquedaClientPage from "./client-page"
import { getDocumentSearchResults } from "@/lib/db-data"

export const dynamic = "force-dynamic";

export default async function BusquedaPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams
  const items = await getDocumentSearchResults(q)

  return <BusquedaClientPage allItems={items} />
}
