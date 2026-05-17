export interface Profile {
  id: string
  full_name: string
  role: 'admin' | 'cashier'
  created_at: string
}

export interface Category {
  id: string
  name: string
  display_order: number
  created_at: string
}

export interface Product {
  id: string
  name: string
  category_id: string
  image_url: string | null
  is_available: boolean
  created_at: string
}

export interface ProductVariant {
  id: string
  product_id: string
  size: 'Regular' | 'Large' | 'Single'
  price: number
  created_at: string
}

export interface ProductWithVariants extends Product {
  variants: ProductVariant[]
  category?: Category
}

export interface Order {
  id: string
  order_number: number
  cashier_id: string
  total_amount: number
  payment_method: 'Cash' | 'GCash'
  amount_paid: number
  change_amount: number
  status: 'pending' | 'completed' | 'cancelled'
  created_at: string
  cashier?: Profile
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  variant_id: string
  product_name: string
  size: string
  price: number
  quantity: number
  subtotal: number
  created_at: string
}

export interface OrderWithItems extends Order {
  items: OrderItem[]
}

export interface CartItem {
  product: Product
  variant: ProductVariant
  quantity: number
}
