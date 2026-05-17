'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Category, ProductWithVariants, ProductVariant } from '@/lib/types'
import { ArrowLeft, Plus, Pencil, Trash2, Search, Package } from 'lucide-react'
import { toast } from 'sonner'

const PRODUCT_IMAGE_MAP: Record<string, string> = {
  'americano': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=640&q=80',
  'beef wrap': 'https://images.unsplash.com/photo-1562967916-eb82221dfb21?auto=format&fit=crop&w=640&q=80',
  'black sugar': 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=640&q=80',
  'blue lemonade': 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=640&q=80',
  'blue yogurt': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=640&q=80',
  'caffe mocha': 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=640&q=80',
  'chai': 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=640&q=80',
  'cheese': 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=640&q=80',
  'coffee': 'https://images.unsplash.com/photo-1529655683826-aba9b3e77383?auto=format&fit=crop&w=640&q=80',
  'food': 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=640&q=80',
}

const getProductInternetImage = (name: string) => {
  const lower = name.toLowerCase()
  for (const term of Object.keys(PRODUCT_IMAGE_MAP)) {
    if (lower.includes(term)) return PRODUCT_IMAGE_MAP[term]
  }
  return PRODUCT_IMAGE_MAP.food
}

const getProductPlaceholderImage = (name: string) =>
  `https://placehold.co/640x480/111827/ffffff?text=${encodeURIComponent(name || 'No Image')}`

interface AdminDashboardProps {
  categories: Category[]
  products: ProductWithVariants[]
}

interface ProductFormData {
  name: string
  category_id: string
  image_url: string
  is_available: boolean
  variants: { size: 'Regular' | 'Large' | 'Single'; price: string }[]
}

export function AdminDashboard({ categories, products }: AdminDashboardProps) {
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<ProductWithVariants | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    category_id: '',
    image_url: '',
    is_available: true,
    variants: [{ size: 'Regular', price: '' }, { size: 'Large', price: '' }],
  })
  const router = useRouter()
  const supabase = createClient()

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = !selectedCategory || product.category_id === selectedCategory
    return matchesSearch && matchesCategory
  })

  const resetForm = () => {
    setFormData({
      name: '',
      category_id: '',
      image_url: '',
      is_available: true,
      variants: [{ size: 'Regular', price: '' }, { size: 'Large', price: '' }],
    })
  }

  const openAddDialog = () => {
    resetForm()
    setIsAddDialogOpen(true)
  }

  const openEditDialog = (product: ProductWithVariants) => {
    setSelectedProduct(product)
    setFormData({
      name: product.name,
      category_id: product.category_id,
      image_url: product.image_url ?? '',
      is_available: product.is_available,
      variants: product.variants.map(v => ({ 
        size: v.size, 
        price: v.price.toString() 
      })),
    })
    setIsEditDialogOpen(true)
  }

  const openDeleteDialog = (product: ProductWithVariants) => {
    setSelectedProduct(product)
    setIsDeleteDialogOpen(true)
  }

  const handleAddProduct = async () => {
    if (!formData.name || !formData.category_id) {
      toast.error('Please fill in all required fields')
      return
    }

    const validVariants = formData.variants.filter(v => v.price && parseFloat(v.price) > 0)
    if (validVariants.length === 0) {
      toast.error('Please add at least one variant with a price')
      return
    }

    setIsLoading(true)

    try {
      // Create product
      const { data: product, error: productError } = await supabase
        .from('products')
        .insert({
          name: formData.name,
          category_id: formData.category_id,
          image_url: formData.image_url || null,
          is_available: formData.is_available,
        })
        .select()
        .single()

      if (productError) throw productError

      // Create variants
      const variantsToInsert = validVariants.map(v => ({
        product_id: product.id,
        size: v.size,
        price: parseFloat(v.price),
      }))

      const { error: variantsError } = await supabase
        .from('product_variants')
        .insert(variantsToInsert)

      if (variantsError) throw variantsError

      toast.success('Product added successfully')
      setIsAddDialogOpen(false)
      resetForm()
      router.refresh()
    } catch (error) {
      console.error('Error adding product:', error)
      toast.error('Failed to add product')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateProduct = async () => {
    if (!selectedProduct || !formData.name || !formData.category_id) {
      toast.error('Please fill in all required fields')
      return
    }

    const validVariants = formData.variants.filter(v => v.price && parseFloat(v.price) > 0)
    if (validVariants.length === 0) {
      toast.error('Please add at least one variant with a price')
      return
    }

    setIsLoading(true)

    try {
      // Update product
      const { error: productError } = await supabase
        .from('products')
        .update({
          name: formData.name,
          category_id: formData.category_id,
          image_url: formData.image_url || null,
          is_available: formData.is_available,
        })
        .eq('id', selectedProduct.id)

      if (productError) throw productError

      // Delete existing variants and create new ones
      const { error: deleteError } = await supabase
        .from('product_variants')
        .delete()
        .eq('product_id', selectedProduct.id)

      if (deleteError) throw deleteError

      const variantsToInsert = validVariants.map(v => ({
        product_id: selectedProduct.id,
        size: v.size,
        price: parseFloat(v.price),
      }))

      const { error: variantsError } = await supabase
        .from('product_variants')
        .insert(variantsToInsert)

      if (variantsError) throw variantsError

      toast.success('Product updated successfully')
      setIsEditDialogOpen(false)
      setSelectedProduct(null)
      resetForm()
      router.refresh()
    } catch (error) {
      console.error('Error updating product:', error)
      toast.error('Failed to update product')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteProduct = async () => {
    if (!selectedProduct) return

    setIsLoading(true)

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', selectedProduct.id)

      if (error) throw error

      toast.success('Product deleted successfully')
      setIsDeleteDialogOpen(false)
      setSelectedProduct(null)
      router.refresh()
    } catch (error) {
      console.error('Error deleting product:', error)
      toast.error('Failed to delete product')
    } finally {
      setIsLoading(false)
    }
  }

  const updateVariant = (index: number, field: 'size' | 'price', value: string) => {
    setFormData(prev => ({
      ...prev,
      variants: prev.variants.map((v, i) => 
        i === index ? { ...v, [field]: value } : v
      ),
    }))
  }

  const addVariant = () => {
    setFormData(prev => ({
      ...prev,
      variants: [...prev.variants, { size: 'Single' as const, price: '' }],
    }))
  }

  const removeVariant = (index: number) => {
    if (formData.variants.length <= 1) return
    setFormData(prev => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }))
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="flex items-center gap-4 px-4 py-3 border-b bg-card">
        <Link href="/pos">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="size-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-lg font-semibold">Product Management</h1>
          <p className="text-xs text-muted-foreground">Add, edit, or remove products</p>
        </div>
        <Button onClick={openAddDialog}>
          <Plus className="size-4 mr-2" />
          Add Product
        </Button>
      </header>

      <div className="p-4">
        {/* Filters */}
        <div className="flex gap-4 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={selectedCategory || 'all'} onValueChange={(v) => setSelectedCategory(v === 'all' ? null : v)}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Package className="size-12 mb-4 opacity-50" />
              <p>No products found</p>
            </div>
          ) : (
            filteredProducts.map(product => (
              <Card key={product.id} className={!product.is_available ? 'opacity-60' : ''}>
                <div className="h-48 overflow-hidden rounded-t-lg bg-slate-100">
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
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-start justify-between gap-2">
                    <span className="line-clamp-2">{product.name}</span>
                    {!product.is_available && (
                      <span className="text-xs bg-muted px-2 py-1 rounded">Unavailable</span>
                    )}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {(product as ProductWithVariants & { category?: { name: string } }).category?.name || 'Uncategorized'}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1 mb-4">
                    {product.variants.map(variant => (
                      <div key={variant.id} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{variant.size}</span>
                        <span className="font-medium">P{variant.price}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => openEditDialog(product)}
                    >
                      <Pencil className="size-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => openDeleteDialog(product)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Add Product Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Product</DialogTitle>
            <DialogDescription>Create a new product with pricing variants</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Product Name</label>
              <Input
                placeholder="Enter product name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Image URL</label>
              <Input
                placeholder="Enter image URL"
                value={formData.image_url}
                onChange={(e) => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Category</label>
              <Select 
                value={formData.category_id} 
                onValueChange={(v) => setFormData(prev => ({ ...prev, category_id: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium">Variants & Pricing</label>
                <Button variant="ghost" size="sm" onClick={addVariant}>
                  <Plus className="size-4 mr-1" />
                  Add
                </Button>
              </div>
              <div className="space-y-2">
                {formData.variants.map((variant, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <Select 
                      value={variant.size} 
                      onValueChange={(v) => updateVariant(index, 'size', v)}
                    >
                      <SelectTrigger className="w-[100px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Regular">Regular</SelectItem>
                        <SelectItem value="Large">Large</SelectItem>
                        <SelectItem value="Single">Single</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      placeholder="Price"
                      value={variant.price}
                      onChange={(e) => updateVariant(index, 'price', e.target.value)}
                      className="flex-1"
                    />
                    {formData.variants.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeVariant(index)}
                      >
                        <Trash2 className="size-4 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddProduct} disabled={isLoading}>
              {isLoading ? 'Adding...' : 'Add Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Product Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>Update product details and pricing</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Product Name</label>
              <Input
                placeholder="Enter product name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Image URL</label>
              <Input
                placeholder="Enter image URL"
                value={formData.image_url}
                onChange={(e) => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Category</label>
              <Select 
                value={formData.category_id} 
                onValueChange={(v) => setFormData(prev => ({ ...prev, category_id: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_available"
                checked={formData.is_available}
                onChange={(e) => setFormData(prev => ({ ...prev, is_available: e.target.checked }))}
                className="size-4"
              />
              <label htmlFor="is_available" className="text-sm">Available for sale</label>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium">Variants & Pricing</label>
                <Button variant="ghost" size="sm" onClick={addVariant}>
                  <Plus className="size-4 mr-1" />
                  Add
                </Button>
              </div>
              <div className="space-y-2">
                {formData.variants.map((variant, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <Select 
                      value={variant.size} 
                      onValueChange={(v) => updateVariant(index, 'size', v)}
                    >
                      <SelectTrigger className="w-[100px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Regular">Regular</SelectItem>
                        <SelectItem value="Large">Large</SelectItem>
                        <SelectItem value="Single">Single</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      placeholder="Price"
                      value={variant.price}
                      onChange={(e) => updateVariant(index, 'price', e.target.value)}
                      className="flex-1"
                    />
                    {formData.variants.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeVariant(index)}
                      >
                        <Trash2 className="size-4 text-muted-foreground" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateProduct} disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{selectedProduct?.name}&quot;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteProduct} disabled={isLoading}>
              {isLoading ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
