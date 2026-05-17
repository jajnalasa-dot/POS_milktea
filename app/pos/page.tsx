import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { POSInterface } from '@/components/pos/pos-interface'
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
    .select('*, variants:product_variants(*)')
    .eq('is_available', true)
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

export default async function POSPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const [categories, products, profile] = await Promise.all([
    getCategories(),
    getProducts(),
    getCurrentUser(),
  ])

  if (!profile) {
    redirect('/login')
  }

  return (
    <POSInterface 
      categories={categories} 
      products={products} 
      currentUser={profile}
    />
  )
}
