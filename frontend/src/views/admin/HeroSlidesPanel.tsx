"use client"

import Image from "next/image"
import { useCallback, useEffect, useState } from "react"
import ConfirmModal from "../../components/ConfirmModal"
import HeroSlideFormModal from "../../components/HeroSlideFormModal"
import { useToast } from "../../components/ui/Toast"
import {
  deleteAdminHeroSlide,
  fetchAdminHeroSlides,
  reorderAdminHeroSlides,
  updateAdminHeroSlideStatus,
  type HeroSlide,
} from "../../lib/heroSlidesApi"

export default function HeroSlidesPanel({ canManage }: { canManage: boolean }) {
  const toast = useToast()
  const [slides, setSlides] = useState<HeroSlide[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [slideToEdit, setSlideToEdit] = useState<HeroSlide | null>(null)
  const [slideToDelete, setSlideToDelete] = useState<HeroSlide | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [reordering, setReordering] = useState(false)

  const loadSlides = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setSlides(await fetchAdminHeroSlides())
    } catch (loadError) {
      console.error("Hero slides could not be loaded.", loadError)
      setError(loadError instanceof Error ? loadError.message : "Hero slides could not be loaded.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSlides()
  }, [loadSlides])

  function openCreateForm() {
    setSlideToEdit(null)
    setIsFormOpen(true)
  }

  function openEditForm(slide: HeroSlide) {
    setSlideToEdit(slide)
    setIsFormOpen(true)
  }

  function handleSaved(saved: HeroSlide, isUpdate: boolean) {
    setSlides((current) => {
      const next = isUpdate
        ? current.map((slide) => slide.id === saved.id ? saved : slide)
        : [...current, saved]
      return next.sort((left, right) => left.sortOrder - right.sortOrder)
    })
    toast.success(isUpdate ? "Hero slide updated." : "Hero slide added.")
    setIsFormOpen(false)
    setSlideToEdit(null)
  }

  async function handleToggle(slide: HeroSlide) {
    setTogglingId(slide.id)
    setError(null)
    try {
      const saved = await updateAdminHeroSlideStatus(slide.id, !slide.isActive)
      setSlides((current) => current.map((item) => item.id === saved.id ? saved : item))
      toast.success(saved.isActive ? "Hero slide activated." : "Hero slide deactivated.")
    } catch (toggleError) {
      const message = toggleError instanceof Error ? toggleError.message : "The hero slide status could not be changed."
      setError(message)
      toast.error(message)
    } finally {
      setTogglingId(null)
    }
  }

  async function moveSlide(index: number, direction: -1 | 1) {
    const targetIndex = index + direction
    if (reordering || targetIndex < 0 || targetIndex >= slides.length) return

    const previous = slides
    const next = [...slides]
    const moving = next[index]
    next[index] = next[targetIndex]
    next[targetIndex] = moving
    setSlides(next)
    setReordering(true)
    setError(null)
    try {
      setSlides(await reorderAdminHeroSlides(next.map((slide) => slide.id)))
    } catch (reorderError) {
      const message = reorderError instanceof Error ? reorderError.message : "The hero slide order could not be saved."
      setSlides(previous)
      setError(message)
      toast.error(message)
    } finally {
      setReordering(false)
    }
  }

  async function handleDelete() {
    if (!slideToDelete) return
    await deleteAdminHeroSlide(slideToDelete.id)
    setSlides((current) => current.filter((slide) => slide.id !== slideToDelete.id))
    toast.success("Hero slide deleted.")
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1565e0]">STOREFRONT CONTENT</div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.01em] text-[#0f1b33]">Hero Section</h1>
          <p className="mt-1 text-[13px] text-[#5b6b86]">
            {canManage
              ? "Activate at least two slides to start the homepage slideshow. They rotate every five seconds; use the arrows to set their order."
              : "View the homepage slideshow. Only managers can change it."}
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={openCreateForm} className="admin-btn-primary text-sm">
            + Add Hero Slide
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e02424]/25 bg-[#fde4e4] p-3 text-sm text-[#e02424]">
          <span>{error}</span>
          <button type="button" onClick={() => void loadSlides()} className="font-bold underline">Retry</button>
        </div>
      )}

      {loading ? (
        <p role="status" className="admin-panel p-6 text-sm text-[#5b6b86]">Loading hero slides…</p>
      ) : slides.length === 0 && !error ? (
        <div className="admin-panel border-dashed p-8 text-center">
          <p className="font-semibold text-[#0f1b33]">No hero slides yet</p>
          <p className="mt-1 text-sm text-[#5b6b86]">The storefront will use its default banner until you add a slide.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {slides.map((slide, index) => (
            <article
              key={slide.id}
              className="admin-panel flex flex-wrap items-center gap-3 p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-14 w-24 flex-shrink-0 overflow-hidden rounded-xl bg-[#f4f7fc] border border-[#eef2f8]">
                <Image
                  src={slide.imageUrl}
                  alt={slide.heading || `Hero slide ${index + 1}`}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-[#5b6b86]">Slide {index + 1}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    slide.isActive ? "bg-[#dcf7e8] text-[#15924d]" : "bg-[#f4f7fc] text-[#5b6b86]"
                  }`}>
                    {slide.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
                <h2 className="truncate font-semibold text-[#0f1b33]">{slide.heading || "Image-only slide"}</h2>
                {(slide.subheading || slide.buttonText) && (
                  <p className="mt-0.5 truncate text-xs text-[#5b6b86]">
                    {slide.subheading || `Button: ${slide.buttonText}`}
                  </p>
                )}
              </div>
              <div className="ml-auto flex max-w-full flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#0f1b33]">
                  <input
                    type="checkbox"
                    checked={slide.isActive}
                    disabled={!canManage || togglingId === slide.id}
                    onChange={() => void handleToggle(slide)}
                    className="h-4 w-4 accent-[#1565e0]"
                  />
                  {togglingId === slide.id ? "Updating…" : slide.isActive ? "Active" : "Inactive"}
                </label>
                {canManage && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void moveSlide(index, -1)}
                      disabled={reordering || index === 0}
                      aria-label={`Move slide ${index + 1} up`}
                      title="Move up"
                      className="admin-btn-secondary px-2.5 py-1.5 text-sm font-semibold disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveSlide(index, 1)}
                      disabled={reordering || index === slides.length - 1}
                      aria-label={`Move slide ${index + 1} down`}
                      title="Move down"
                      className="admin-btn-secondary px-2.5 py-1.5 text-sm font-semibold disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(slide)}
                      className="admin-btn-secondary px-3 py-1.5 text-xs font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideToDelete(slide)}
                      className="admin-btn-danger px-3 py-1.5 text-xs"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <HeroSlideFormModal
        isOpen={isFormOpen}
        slide={slideToEdit}
        onClose={() => {
          setIsFormOpen(false)
          setSlideToEdit(null)
        }}
        onSaved={handleSaved}
      />
      <ConfirmModal
        isOpen={slideToDelete !== null}
        title="Delete Hero Slide"
        message={`Delete "${slideToDelete?.heading || "this hero slide"}"? This cannot be undone.`}
        confirmLabel="Delete Slide"
        danger
        onConfirm={handleDelete}
        onClose={() => setSlideToDelete(null)}
      />
    </div>
  )
}
