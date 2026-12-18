import { createPageMetadata } from '@/lib/seo'
import { fetchPublicCategoryImages } from '@/lib/categoryImagesApi'
import CategoriesPage from '@/views/CategoriesPage'

export const metadata = createPageMetadata({
  title: 'Categories',
  description: 'Browse DubazaarMart categories including beauty, electronics, fashion, phones, furniture, appliances, health, sports, accessories, and toys.',
  path: '/categories',
})

export default async function Page() {
  const imagesResult = await Promise.allSettled([fetchPublicCategoryImages()])
  const initialCategoryImages = imagesResult[0].status === 'fulfilled'
    ? Object.fromEntries(imagesResult[0].value.map(({ categoryId, imageUrl }) => [categoryId, imageUrl]))
    : undefined

  return <CategoriesPage initialCategoryImages={initialCategoryImages} />
}
