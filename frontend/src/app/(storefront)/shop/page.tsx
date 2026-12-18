import type { Metadata } from 'next'
import { createPageMetadata } from '@/lib/seo'
import { fetchPublicCategoryImages } from '@/lib/categoryImagesApi'
import { categories as knownCategories } from '@/data/products'
import { fetchActiveProducts } from '@/lib/server-products'
import ShopPage from '@/views/ShopPage'

type Props = {
  searchParams: Promise<{ category?: string | string[] }>
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams
  const category = Array.isArray(params.category) ? params.category[0] : params.category
  if (!category) {
    return createPageMetadata({
      title: 'Shop All Products',
      description: 'Browse DubazaarMart products across beauty, electronics, fashion, phones, home, health, sports, accessories, and toys.',
      path: '/shop',
    })
  }

  const normalizedCategory = category.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const knownCategory = knownCategories.find(
    (candidate) => candidate.id.toLowerCase() === normalizedCategory
      || candidate.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === normalizedCategory,
  )
  const products = await fetchActiveProducts()
  const categoryProducts = products.filter((product) => {
    const productCategory = product.category.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const productCategoryInfo = knownCategories.find((candidate) => candidate.id === productCategory)
    return productCategory === normalizedCategory || productCategoryInfo?.parentId === knownCategory?.id
  })
  if (!categoryProducts.length) {
    return createPageMetadata({
      title: knownCategory ? `${knownCategory.name} at DubazaarMart` : 'Shop All Products',
      description: 'Browse the DubazaarMart product catalog.',
      path: '/shop',
      noIndex: true,
    })
  }

  const categoryName = knownCategory?.name ?? category
  const brands = [...new Set(categoryProducts.map((product) => product.brand).filter(Boolean))]
  const description = `Shop ${categoryName} in Rwanda at DubazaarMart. Browse ${categoryProducts.length} products${brands.length ? ` from ${brands.slice(0, 3).join(', ')}` : ''}.`
  return createPageMetadata({
    title: `${categoryName} in Rwanda`,
    description: description.slice(0, 160),
    path: `/shop?category=${encodeURIComponent(knownCategory?.id ?? normalizedCategory)}`,
  })
}

export default async function Page({ searchParams }: Props) {
  const params = await searchParams
  const category = Array.isArray(params.category) ? params.category[0] : params.category
  const imagesResult = await Promise.allSettled([fetchPublicCategoryImages()])
  const initialCategoryImages = imagesResult[0].status === 'fulfilled'
    ? Object.fromEntries(imagesResult[0].value.map(({ categoryId, imageUrl }) => [categoryId, imageUrl]))
    : undefined

  return <ShopPage initialCategory={category} initialCategoryImages={initialCategoryImages} />
}
