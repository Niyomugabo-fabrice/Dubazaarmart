"use client"

import Image from 'next/image'
import Link from 'next/link'
import { topLevelCategories } from '../data/products'
import { useCategoryImages, type CategoryImageMap } from '../store/categoryImagesStore'

export default function CategoriesPage({ initialCategoryImages }: { initialCategoryImages?: CategoryImageMap }) {
  const { categoryImages, error } = useCategoryImages(initialCategoryImages)

  return (
    <div className="min-h-screen pt-6 pb-16" style={{ background: '#FFFFFF' }}>
      <div className="max-w-7xl mx-auto px-4 lg:px-8">
        <div className="badge mb-2 pt-8" style={{ color: '#FF6A00' }}>BROWSE</div>
        <h1 className="text-4xl font-bold text-[#111111] mb-3">All Categories</h1>
        <p className="mb-10" style={{ color: '#111111' }}>Browse beauty, electronics, fashion, phones, furniture, appliances, health, sports, accessories, and toys.</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {topLevelCategories.map((cat) => {
            const imageUrl = categoryImages[cat.id]
            return (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.id}`}
                className={`card-hover group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E2E8F0] ${imageUrl ? "bg-white" : "bg-[#334155]"}`}
              >
                {imageUrl && (
                  <Image
                    src={imageUrl}
                    alt=""
                    fill
                    unoptimized
                    sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                    className="object-contain"
                  />
                )}
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-4 text-left text-base font-bold text-white sm:text-lg">{cat.name}</span>
              </Link>
            )
          })}
        </div>
        {error && (
          <p role="alert" className="mt-4 text-center text-xs text-[#0B5B24]">
            Category images are temporarily unavailable. Showing placeholders.
          </p>
        )}
      </div>
    </div>
  )
}
