import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SalesReports } from '@/components/reports/sales-reports'
import type { OrderWithItems } from '@/lib/types'

async function getOrders(): Promise<OrderWithItems[]> {
  const supabase = await createClient()
  
  // Get orders from the last 30 days
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const { data: orders } = await supabase
    .from('orders')
    .select(`
      *,
      cashier:profiles(full_name),
      items:order_items(*)
    `)
    .gte('created_at', thirtyDaysAgo.toISOString())
    .order('created_at', { ascending: false })
  
  return orders || []
}

export default async function ReportsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const orders = await getOrders()

  return <SalesReports orders={orders} />
}
