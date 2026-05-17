'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import type { CartItem, Profile } from '@/lib/types'
import { Minus, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface CartProps {
  items: CartItem[]
  currentUser: Profile
  onUpdateQuantity: (index: number, quantity: number) => void
  onRemoveItem: (index: number) => void
  onClearCart: () => void
}

export function Cart({ items, currentUser, onUpdateQuantity, onRemoveItem, onClearCart }: CartProps) {
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'GCash'>('Cash')
  const [amountPaid, setAmountPaid] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const total = items.reduce((sum, item) => sum + item.variant.price * item.quantity, 0)
  const amountPaidNum = parseFloat(amountPaid) || 0
  const change = amountPaidNum - total

  const quickAmounts = [50, 100, 200, 500, 1000]

  const handleCheckout = async () => {
    if (items.length === 0) {
      toast.error('Cart is empty')
      return
    }

    if (paymentMethod === 'Cash' && amountPaidNum < total) {
      toast.error('Insufficient payment amount')
      return
    }

    setIsProcessing(true)

    try {
      // For GCash, amount paid equals total
      const finalAmountPaid = paymentMethod === 'GCash' ? total : amountPaidNum
      const finalChange = paymentMethod === 'GCash' ? 0 : change

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          cashier_id: currentUser.id,
          total_amount: total,
          payment_method: paymentMethod,
          amount_paid: finalAmountPaid,
          change_amount: finalChange,
          status: 'completed',
        })
        .select()
        .single()

      if (orderError) throw orderError

      // Create order items
      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.product.id,
        variant_id: item.variant.id,
        product_name: item.product.name,
        size: item.variant.size,
        price: item.variant.price,
        quantity: item.quantity,
        subtotal: item.variant.price * item.quantity,
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) throw itemsError

      toast.success(`Order #${order.order_number} completed!`)
      onClearCart()
      setAmountPaid('')
      router.refresh()
    } catch (error) {
      console.error('Checkout error:', error)
      toast.error('Failed to process order')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="w-[380px] border-l bg-card flex flex-col">
      {/* Cart Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="font-semibold">Current Order</h2>
        {items.length > 0 && (
          <Button variant="ghost" size="sm" onClick={onClearCart}>
            <X className="size-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto p-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <p>Cart is empty</p>
            <p className="text-sm">Tap products to add</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item, index) => (
              <Card key={`${item.product.id}-${item.variant.id}`} className="p-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm truncate">{item.product.name}</h4>
                    <p className="text-xs text-muted-foreground">{item.variant.size}</p>
                    <p className="text-sm text-primary font-medium mt-1">
                      P{item.variant.price.toFixed(0)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-destructive"
                    onClick={() => onRemoveItem(index)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      onClick={() => onUpdateQuantity(index, item.quantity - 1)}
                    >
                      <Minus className="size-4" />
                    </Button>
                    <span className="w-8 text-center font-medium">{item.quantity}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      onClick={() => onUpdateQuantity(index, item.quantity + 1)}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                  <p className="font-semibold">
                    P{(item.variant.price * item.quantity).toFixed(0)}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Checkout Section */}
      <div className="border-t p-4 flex flex-col gap-4">
        {/* Total */}
        <div className="flex justify-between items-center">
          <span className="text-lg font-medium">Total</span>
          <span className="text-2xl font-bold text-primary">P{total.toFixed(0)}</span>
        </div>

        {/* Payment Method */}
        <div className="flex gap-2">
          <Button
            variant={paymentMethod === 'Cash' ? 'default' : 'outline'}
            className={cn(
              "flex-1",
              paymentMethod === 'Cash' && "bg-primary text-primary-foreground"
            )}
            onClick={() => setPaymentMethod('Cash')}
          >
            Cash
          </Button>
          <Button
            variant={paymentMethod === 'GCash' ? 'default' : 'outline'}
            className={cn(
              "flex-1",
              paymentMethod === 'GCash' && "bg-primary text-primary-foreground"
            )}
            onClick={() => setPaymentMethod('GCash')}
          >
            GCash
          </Button>
        </div>

        {/* Cash Payment Input */}
        {paymentMethod === 'Cash' && (
          <>
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Amount Paid</label>
              <Input
                type="number"
                placeholder="Enter amount"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="text-lg h-12"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {quickAmounts.map(amount => (
                <Button
                  key={amount}
                  variant="secondary"
                  size="sm"
                  onClick={() => setAmountPaid(amount.toString())}
                  className="flex-1 min-w-[60px]"
                >
                  {amount}
                </Button>
              ))}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAmountPaid(total.toString())}
                className="flex-1 min-w-[60px]"
              >
                Exact
              </Button>
            </div>
            {amountPaidNum > 0 && (
              <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                <span className="font-medium">Change</span>
                <span className={cn(
                  "text-xl font-bold",
                  change >= 0 ? "text-success" : "text-destructive"
                )}>
                  P{change >= 0 ? change.toFixed(0) : '—'}
                </span>
              </div>
            )}
          </>
        )}

        {/* Checkout Button */}
        <Button
          className="w-full h-14 text-lg font-semibold"
          disabled={items.length === 0 || isProcessing || (paymentMethod === 'Cash' && amountPaidNum < total)}
          onClick={handleCheckout}
        >
          {isProcessing ? 'Processing...' : `Complete Order`}
        </Button>
      </div>
    </div>
  )
}
