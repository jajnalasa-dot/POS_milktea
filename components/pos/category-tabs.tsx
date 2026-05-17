'use client'

import { Button } from '@/components/ui/button'
import type { Category } from '@/lib/types'
import { cn } from '@/lib/utils'

interface CategoryTabsProps {
  categories: Category[]
  selectedCategory: string | null
  onSelectCategory: (categoryId: string | null) => void
}

export function CategoryTabs({ categories, selectedCategory, onSelectCategory }: CategoryTabsProps) {
  return (
    <div className="flex gap-2 p-3 overflow-x-auto border-b bg-card/50">
      <Button
        variant={selectedCategory === null ? 'default' : 'secondary'}
        size="sm"
        onClick={() => onSelectCategory(null)}
        className={cn(
          "whitespace-nowrap",
          selectedCategory === null && "bg-primary text-primary-foreground"
        )}
      >
        All Items
      </Button>
      {categories.map(category => (
        <Button
          key={category.id}
          variant={selectedCategory === category.id ? 'default' : 'secondary'}
          size="sm"
          onClick={() => onSelectCategory(category.id)}
          className={cn(
            "whitespace-nowrap",
            selectedCategory === category.id && "bg-primary text-primary-foreground"
          )}
        >
          {category.name}
        </Button>
      ))}
    </div>
  )
}
