'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { OrderWithItems } from '@/lib/types'
import { ArrowLeft, Search, Receipt, Printer } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'

interface OrderHistoryProps {
  orders: OrderWithItems[]
}

export function OrderHistory({ orders }: OrderHistoryProps) {
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)

  const filteredOrders = orders.filter(order => 
    order.order_number.toString().includes(search) ||
    order.items.some(item => item.product_name.toLowerCase().includes(search.toLowerCase()))
  )

  const handlePrint = () => {
    if (selectedOrder && receiptRef.current) {
      const printContent = receiptRef.current.innerHTML
      const printWindow = window.open('', '_blank')
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Receipt #${selectedOrder.order_number}</title>
              <style>
                body { 
                  font-family: 'Courier New', monospace; 
                  padding: 20px; 
                  max-width: 300px; 
                  margin: 0 auto;
                }
                .receipt-header { text-align: center; margin-bottom: 20px; }
                .receipt-header h1 { font-size: 18px; margin: 0; }
                .receipt-header p { font-size: 12px; margin: 5px 0; }
                .receipt-items { border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 10px 0; margin: 10px 0; }
                .receipt-item { display: flex; justify-content: space-between; font-size: 12px; margin: 5px 0; }
                .receipt-item-name { flex: 1; }
                .receipt-totals { margin-top: 10px; }
                .receipt-totals div { display: flex; justify-content: space-between; font-size: 12px; margin: 5px 0; }
                .receipt-totals .total { font-weight: bold; font-size: 14px; }
                .receipt-footer { text-align: center; margin-top: 20px; font-size: 12px; }
              </style>
            </head>
            <body>${printContent}</body>
          </html>
        `)
        printWindow.document.close()
        printWindow.print()
      }
    }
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
        <div>
          <h1 className="text-lg font-semibold">Order History</h1>
          <p className="text-xs text-muted-foreground">View past transactions</p>
        </div>
      </header>

      <div className="flex h-[calc(100vh-57px)]">
        {/* Order List */}
        <div className="w-[400px] border-r flex flex-col">
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search order number or product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 pt-0">
            <div className="flex flex-col gap-2">
              {filteredOrders.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No orders found</p>
              ) : (
                filteredOrders.map(order => (
                  <Card
                    key={order.id}
                    className={`cursor-pointer transition-colors hover:border-primary ${
                      selectedOrder?.id === order.id ? 'border-primary bg-primary/5' : ''
                    }`}
                    onClick={() => setSelectedOrder(order)}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">Order #{order.order_number}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-primary">P{order.total_amount}</p>
                          <p className="text-xs text-muted-foreground">{order.payment_method}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Order Details / Receipt */}
        <div className="flex-1 flex flex-col">
          {selectedOrder ? (
            <>
              <div className="flex items-center justify-between p-4 border-b">
                <h2 className="font-semibold">Order #{selectedOrder.order_number}</h2>
                <Button onClick={handlePrint} variant="outline" size="sm">
                  <Printer className="size-4 mr-2" />
                  Print Receipt
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <Card>
                  <CardContent className="p-6">
                    {/* Receipt Content */}
                    <div ref={receiptRef}>
                      <div className="receipt-header text-center mb-6">
                        <h1 className="text-xl font-bold">SEBU-CHA</h1>
                        <p className="text-sm text-muted-foreground">Premium Milk Tea</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {format(new Date(selectedOrder.created_at), 'PPpp')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Cashier: {(selectedOrder as OrderWithItems & { cashier?: { full_name: string } }).cashier?.full_name || 'Unknown'}
                        </p>
                      </div>

                      <div className="receipt-items border-t border-b border-dashed py-4 my-4">
                        {selectedOrder.items.map(item => (
                          <div key={item.id} className="receipt-item flex justify-between text-sm mb-2">
                            <div className="receipt-item-name flex-1">
                              <p>{item.product_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {item.size} x{item.quantity} @ P{item.price}
                              </p>
                            </div>
                            <p className="font-medium">P{item.subtotal}</p>
                          </div>
                        ))}
                      </div>

                      <div className="receipt-totals space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Subtotal</span>
                          <span>P{selectedOrder.total_amount}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Payment ({selectedOrder.payment_method})</span>
                          <span>P{selectedOrder.amount_paid}</span>
                        </div>
                        {selectedOrder.payment_method === 'Cash' && (
                          <div className="flex justify-between text-sm">
                            <span>Change</span>
                            <span>P{selectedOrder.change_amount}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-lg pt-2 border-t">
                          <span>TOTAL</span>
                          <span className="text-primary">P{selectedOrder.total_amount}</span>
                        </div>
                      </div>

                      <div className="receipt-footer text-center mt-6 text-sm text-muted-foreground">
                        <p>Thank you for your purchase!</p>
                        <p>Please come again</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <Receipt className="size-16 mb-4 opacity-50" />
              <p>Select an order to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
