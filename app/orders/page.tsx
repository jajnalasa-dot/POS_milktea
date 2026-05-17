import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OrderHistory } from '@/components/orders/order-history'
import type { OrderWithItems } from '@/lib/types'

async function getOrders(): Promise<OrderWithItems[]> {
  const supabase = await createClient()
  
  // Get orders with items
  const { data: orders } = await supabase
    .from('orders')
    .select(`
      *,
      cashier:profiles(full_name),
      items:order_items(*)
    `)
    .order('created_at', { ascending: false })
    .limit(100)
  
  return orders || []
}

export default async function OrdersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const orders = await getOrders()

  return <OrderHistory orders={orders} />
}
