import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminDashboard } from '@/components/admin/admin-dashboard'
import type { Category, ProductWithVariants, Profile } from '@/lib/types'

async function getCategories(): Promise<Category[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('categories')
    .select('*')
    .order('display_order')
  return data || []
}

async function getProducts(): Promise<ProductWithVariants[]> {
  const supabase = await createClient()
  const { data: products } = await supabase
    .from('products')
    .select('*, variants:product_variants(*), category:categories(name)')
    .order('name')
  return products || []
}

async function getCurrentUser(): Promise<Profile | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  
  return profile
}

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const profile = await getCurrentUser()
  
  // Only admins can access this page
  if (!profile || profile.role !== 'admin') {
    redirect('/pos')
  }

  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts(),
  ])

  return (
    <AdminDashboard 
      categories={categories} 
      products={products}
    />
  )
}
