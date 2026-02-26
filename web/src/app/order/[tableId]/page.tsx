import { redirect } from "next/navigation"

interface PageProps {
  params: Promise<{ tableId: string }>
  searchParams: Promise<{ name?: string }>
}

// This page should normally be redirected by middleware
// to /api/order-page/[tableId] (pure HTML version)
// This is just a fallback
export default async function CustomerOrderPage({ params, searchParams }: PageProps) {
  const { tableId } = await params
  const { name } = await searchParams
  const tableName = name || "โต๊ะ"

  // Fallback redirect (middleware should handle this first)
  redirect(`/api/order-page/${tableId}?name=${encodeURIComponent(tableName)}`)
}
