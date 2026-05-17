'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { ProductGrid } from './product-grid'
import { Cart } from './cart'
import { CategoryTabs } from './category-tabs'
import type { Category, ProductWithVariants, Profile, CartItem } from '@/lib/types'
import { LogOut, History, BarChart3, Settings } from 'lucide-react'
import Link from 'next/link'

interface POSInterfaceProps {
  categories: Category[]
  products: ProductWithVariants[]
  currentUser: Profile
}

export function POSInterface({ categories, products, currentUser }: POSInterfaceProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [cart, setCart] = useState<CartItem[]>([])
  const router = useRouter()
  const supabase = createClient()

  const filteredProducts = selectedCategory
    ? products.filter(p => p.category_id === selectedCategory)
    : products

  const addToCart = (product: ProductWithVariants, variantId: string) => {
    const variant = product.variants.find(v => v.id === variantId)
    if (!variant) return

    setCart(prev => {
      const existingIndex = prev.findIndex(
        item => item.product.id === product.id && item.variant.id === variantId
      )
      if (existingIndex >= 0) {
        const newCart = [...prev]
        newCart[existingIndex] = {
          ...newCart[existingIndex],
          quantity: newCart[existingIndex].quantity + 1,
        }
        return newCart
      }
      return [...prev, { product, variant, quantity: 1 }]
    })
  }

  const updateQuantity = (index: number, quantity: number) => {
    if (quantity <= 0) {
      setCart(prev => prev.filter((_, i) => i !== index))
    } else {
      setCart(prev => {
        const newCart = [...prev]
        newCart[index] = { ...newCart[index], quantity }
        return newCart
      })
    }
  }

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index))
  }

  const clearCart = () => {
    setCart([])
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b bg-card">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary">
            <span className="text-lg font-bold text-primary-foreground">SC</span>
          </div>
          <div>
            <h1 className="text-lg font-semibold">Sebu-Cha POS</h1>
            <p className="text-xs text-muted-foreground">Premium Milk Tea</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground mr-2">
            {currentUser.full_name}
          </span>
          <Link href="/orders">
            <Button variant="ghost" size="icon" title="Order History">
              <History className="size-5" />
            </Button>
          </Link>
          <Link href="/reports">
            <Button variant="ghost" size="icon" title="Sales Reports">
              <BarChart3 className="size-5" />
            </Button>
          </Link>
          {currentUser.role === 'admin' && (
            <Link href="/admin">
              <Button variant="ghost" size="icon" title="Admin">
                <Settings className="size-5" />
              </Button>
            </Link>
          )}
          <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout">
            <LogOut className="size-5" />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Side - Products */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <CategoryTabs
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />
          <ProductGrid
            products={filteredProducts}
            onAddToCart={addToCart}
          />
        </div>

        {/* Right Side - Cart */}
        <Cart
          items={cart}
          currentUser={currentUser}
          onUpdateQuantity={updateQuantity}
          onRemoveItem={removeFromCart}
          onClearCart={clearCart}
        />
      </div>
    </div>
  )
}
