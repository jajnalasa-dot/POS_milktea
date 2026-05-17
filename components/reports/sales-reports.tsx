'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { OrderWithItems } from '@/lib/types'
import { ArrowLeft, TrendingUp, DollarSign, ShoppingBag, Users } from 'lucide-react'
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, isWithinInterval, subDays } from 'date-fns'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'

interface SalesReportsProps {
  orders: OrderWithItems[]
}

type DateRange = 'today' | 'week' | 'month'

export function SalesReports({ orders }: SalesReportsProps) {
  const [dateRange, setDateRange] = useState<DateRange>('today')

  const filteredOrders = useMemo(() => {
    const now = new Date()
    
    return orders.filter(order => {
      const orderDate = new Date(order.created_at)
      
      switch (dateRange) {
        case 'today':
          return isWithinInterval(orderDate, {
            start: startOfDay(now),
            end: endOfDay(now),
          })
        case 'week':
          return isWithinInterval(orderDate, {
            start: startOfWeek(now, { weekStartsOn: 1 }),
            end: endOfWeek(now, { weekStartsOn: 1 }),
          })
        case 'month':
          return orderDate >= subDays(now, 30)
        default:
          return true
      }
    })
  }, [orders, dateRange])

  const stats = useMemo(() => {
    const totalSales = filteredOrders.reduce((sum, order) => sum + Number(order.total_amount), 0)
    const totalOrders = filteredOrders.length
    const totalItems = filteredOrders.reduce((sum, order) => 
      sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0
    )
    const uniqueCashiers = new Set(filteredOrders.map(order => order.cashier_id)).size
    const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0

    return {
      totalSales,
      totalOrders,
      totalItems,
      uniqueCashiers,
      avgOrderValue,
    }
  }, [filteredOrders])

  // Daily sales data for bar chart
  const dailySalesData = useMemo(() => {
    const salesByDay: { [key: string]: number } = {}
    const days = dateRange === 'today' ? 1 : dateRange === 'week' ? 7 : 30
    
    // Initialize all days with 0
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(new Date(), i)
      const key = format(date, 'MMM dd')
      salesByDay[key] = 0
    }
    
    // Fill in actual sales
    filteredOrders.forEach(order => {
      const key = format(new Date(order.created_at), 'MMM dd')
      if (salesByDay[key] !== undefined) {
        salesByDay[key] += Number(order.total_amount)
      }
    })
    
    return Object.entries(salesByDay).map(([date, sales]) => ({
      date,
      sales,
    }))
  }, [filteredOrders, dateRange])

  // Payment method distribution for pie chart
  const paymentMethodData = useMemo(() => {
    const cashOrders = filteredOrders.filter(o => o.payment_method === 'Cash')
    const gcashOrders = filteredOrders.filter(o => o.payment_method === 'GCash')
    
    return [
      { name: 'Cash', value: cashOrders.length, amount: cashOrders.reduce((sum, o) => sum + Number(o.total_amount), 0) },
      { name: 'GCash', value: gcashOrders.length, amount: gcashOrders.reduce((sum, o) => sum + Number(o.total_amount), 0) },
    ].filter(d => d.value > 0)
  }, [filteredOrders])

  // Top selling products
  const topProducts = useMemo(() => {
    const productSales: { [key: string]: { name: string; quantity: number; revenue: number } } = {}
    
    filteredOrders.forEach(order => {
      order.items.forEach(item => {
        if (!productSales[item.product_name]) {
          productSales[item.product_name] = { name: item.product_name, quantity: 0, revenue: 0 }
        }
        productSales[item.product_name].quantity += item.quantity
        productSales[item.product_name].revenue += Number(item.subtotal)
      })
    })
    
    return Object.values(productSales)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10)
  }, [filteredOrders])

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))']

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
          <h1 className="text-lg font-semibold">Sales Reports</h1>
          <p className="text-xs text-muted-foreground">View sales analytics and trends</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={dateRange === 'today' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDateRange('today')}
          >
            Today
          </Button>
          <Button
            variant={dateRange === 'week' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDateRange('week')}
          >
            This Week
          </Button>
          <Button
            variant={dateRange === 'month' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDateRange('month')}
          >
            30 Days
          </Button>
        </div>
      </header>

      <div className="p-4 space-y-4">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10">
                  <DollarSign className="size-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Sales</p>
                  <p className="text-2xl font-bold">P{stats.totalSales.toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-chart-2/10">
                  <ShoppingBag className="size-6 text-chart-2" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Orders</p>
                  <p className="text-2xl font-bold">{stats.totalOrders}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-chart-3/10">
                  <TrendingUp className="size-6 text-chart-3" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Avg Order Value</p>
                  <p className="text-2xl font-bold">P{stats.avgOrderValue.toFixed(0)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-chart-4/10">
                  <Users className="size-6 text-chart-4" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Items Sold</p>
                  <p className="text-2xl font-bold">{stats.totalItems}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Sales Trend Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Sales Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {dailySalesData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailySalesData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="date" 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        axisLine={{ stroke: 'hsl(var(--border))' }}
                      />
                      <YAxis 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        axisLine={{ stroke: 'hsl(var(--border))' }}
                        tickFormatter={(value) => `P${value}`}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                        labelStyle={{ color: 'hsl(var(--foreground))' }}
                        formatter={(value: number) => [`P${value.toLocaleString()}`, 'Sales']}
                      />
                      <Bar 
                        dataKey="sales" 
                        fill="hsl(var(--primary))" 
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No sales data for this period
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Payment Method Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payment Methods</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {paymentMethodData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentMethodData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {paymentMethodData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                        }}
                        formatter={(value: number, name: string, props: { payload: { amount: number } }) => [
                          `${value} orders (P${props.payload.amount.toLocaleString()})`,
                          name
                        ]}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No data for this period
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Selling Products</CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts.length > 0 ? (
              <div className="space-y-4">
                {topProducts.map((product, index) => (
                  <div key={product.name} className="flex items-center gap-4">
                    <span className="text-sm font-medium text-muted-foreground w-6">
                      #{index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {product.quantity} sold
                      </p>
                    </div>
                    <p className="font-semibold text-primary">
                      P{product.revenue.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No sales data for this period
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
