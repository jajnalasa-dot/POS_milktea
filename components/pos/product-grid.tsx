'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { ProductWithVariants } from '@/lib/types'
import { cn } from '@/lib/utils'

const PRODUCT_IMAGE_MAP: Record<string, string> = {
  'americano': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=480&q=80',
  'beef wrap': 'https://images.unsplash.com/photo-1562967916-eb82221dfb21?auto=format&fit=crop&w=480&q=80',
  'black sugar': 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=480&q=80',
  'blue lemonade': 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=480&q=80',
  'blue yogurt': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=480&q=80',
  'caffe mocha': 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=480&q=80',
  'chai': 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=480&q=80',
  'cheese': 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=480&q=80',
  'coffee': 'https://images.unsplash.com/photo-1529655683826-aba9b3e77383?auto=format&fit=crop&w=480&q=80',
  'food': 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=480&q=80',
}

const getProductInternetImage = (name: string) => {
  const lower = name.toLowerCase()
  for (const term of Object.keys(PRODUCT_IMAGE_MAP)) {
    if (lower.includes(term)) return PRODUCT_IMAGE_MAP[term]
  }
  return PRODUCT_IMAGE_MAP.food
}

const getProductPlaceholderImage = (name: string) =>
  `https://placehold.co/480x360/111827/ffffff?text=${encodeURIComponent(name || 'No Image')}`

interface ProductGridProps {
  products: ProductWithVariants[]
  onAddToCart: (product: ProductWithVariants, variantId: string) => void
}

export function ProductGrid({ products, onAddToCart }: ProductGridProps) {
  const [selectedProduct, setSelectedProduct] = useState<ProductWithVariants | null>(null)

  const handleProductClick = (product: ProductWithVariants) => {
    // If only one variant (Single size), add directly
    if (product.variants.length === 1) {
      onAddToCart(product, product.variants[0].id)
      return
    }
    // Otherwise show size selection
    setSelectedProduct(product)
  }

  const handleSizeSelect = (variantId: string) => {
    if (selectedProduct) {
      onAddToCart(selectedProduct, variantId)
      setSelectedProduct(null)
    }
  }

  const getLowestPrice = (product: ProductWithVariants) => {
    if (product.variants.length === 0) return 0
    return Math.min(...product.variants.map(v => v.price))
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {products.map(product => (
            <Card
              key={product.id}
              className={cn(
                "flex flex-col p-3 cursor-pointer hover:border-primary transition-colors",
                "active:scale-[0.98] transform"
              )}
              onClick={() => handleProductClick(product)}
            >
              <div className="mb-3 h-28 overflow-hidden rounded-lg bg-slate-100">
                <img
                  src={product.image_url || getProductInternetImage(product.name)}
                  alt={product.name}
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    const target = event.currentTarget as HTMLImageElement
                    if (!target.dataset.fallbackApplied) {
                      target.dataset.fallbackApplied = 'true'
                      target.src = getProductPlaceholderImage(product.name)
                    }
                  }}
                />
              </div>
              <div className="flex-1 flex flex-col justify-between min-h-[80px]">
                <h3 className="font-medium text-sm line-clamp-2">{product.name}</h3>
                <div className="mt-2">
                  <p className="text-primary font-semibold">
                    {product.variants.length === 1 
                      ? `P${product.variants[0].price.toFixed(0)}`
                      : `P${getLowestPrice(product).toFixed(0)}+`
                    }
                  </p>
                  {product.variants.length > 1 && (
                    <p className="text-xs text-muted-foreground">
                      {product.variants.map(v => v.size).join(' / ')}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Size Selection Modal */}
      {selectedProduct && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setSelectedProduct(null)}
        >
          <Card 
            className="w-full max-w-sm mx-4 p-6"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-4 text-center">{selectedProduct.name}</h3>
            <p className="text-sm text-muted-foreground text-center mb-4">Select size</p>
            <div className="flex flex-col gap-3">
              {selectedProduct.variants
                .sort((a, b) => a.price - b.price)
                .map(variant => (
                  <Button
                    key={variant.id}
                    variant="outline"
                    className="w-full h-14 flex justify-between items-center px-4 hover:bg-primary hover:text-primary-foreground"
                    onClick={() => handleSizeSelect(variant.id)}
                  >
                    <span className="font-medium">{variant.size}</span>
                    <span className="font-semibold">P{variant.price.toFixed(0)}</span>
                  </Button>
                ))}
            </div>
            <Button 
              variant="ghost" 
              className="w-full mt-4"
              onClick={() => setSelectedProduct(null)}
            >
              Cancel
            </Button>
          </Card>
        </div>
      )}
    </>
  )
}
