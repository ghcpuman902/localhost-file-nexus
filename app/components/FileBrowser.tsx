"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import { Upload, Folder, FileIcon, Image as LucideImage, ExternalLink, Download, ChevronRight, X } from "lucide-react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { isImageFile, isSvgFile, splitFilename, shouldShowFile, formatFileSize } from "@/lib/file-utils";
import { cn } from "@/lib/utils";

type UnifiedStatus = 'server' | 'idle' | 'uploading' | 'success' | 'error'

interface UnifiedItem {
  key: string
  name: string
  size: number
  isDirectory: boolean
  url?: string
  status: UnifiedStatus
  progress?: number
  error?: string
  file?: File
  addedAt: number
}

const generateItemKey = (name: string, size: number) => `${name}:${size}`

/** Ref-counted: while any preview modal is mounted, <main> stays inert; delayed unlock absorbs iOS ghost taps. */
let mainInertModalDepth = 0

const setMainInertFromPreviewModal = (mounted: boolean) => {
  const main = document.querySelector("main")
  if (!main) return
  if (mounted) {
    mainInertModalDepth++
    if (mainInertModalDepth === 1) main.setAttribute("inert", "")
    return
  }
  mainInertModalDepth--
  if (mainInertModalDepth < 0) mainInertModalDepth = 0
  window.setTimeout(() => {
    if (mainInertModalDepth === 0) main.removeAttribute("inert")
  }, 450)
}

const Breadcrumb = ({ fileRoot, currentPath }: { fileRoot?: string, currentPath?: string }) => {
  const pathSegments = currentPath ? currentPath.split('/') : []
  
  return (
    <div className="border-t border-border px-3 py-2 bg-muted/30">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium text-foreground whitespace-nowrap">{fileRoot || 'Repository Root'}</span>
        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        <span className="text-muted-foreground whitespace-nowrap">public</span>
        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        {currentPath ? (
          <Link 
            href="/browse" 
            className="text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
          >
            uploads
          </Link>
        ) : (
          <span className="text-muted-foreground whitespace-nowrap">uploads</span>
        )}
        {pathSegments.map((segment, index) => (
          <span key={index} className="flex items-center gap-2">
            <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <Link 
              href={`/browse/${pathSegments.slice(0, index + 1).join('/')}`}
              className="text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
            >
              {segment}
            </Link>
          </span>
        ))}
      </div>
    </div>
  )
}

const ImageTouchPreviewModal = ({
  item,
  onClose,
}: {
  item: UnifiedItem
  onClose: () => void
}) => {
  const fileUrl = item.url || `/uploads/${item.name}`

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  useEffect(() => {
    setMainInertFromPreviewModal(true)
    return () => setMainInertFromPreviewModal(false)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  const handleBackdropClick = () => {
    onClose()
  }

  const handleImageAreaClick = (e: React.MouseEvent) => {
    e.stopPropagation()
  }

  const handleCloseClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[9999] isolate flex touch-manipulation flex-col bg-neutral-400/10 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${item.name}`}
    >
      <div
        className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-foreground shadow-sm backdrop-blur-sm"
        onPointerDown={(e) => {
          e.stopPropagation()
        }}
      >
        <p className="min-w-0 truncate text-base font-medium md:text-sm">{item.name}</p>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={fileUrl}
            download={item.name}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 touch-manipulation md:text-sm"
            onPointerDown={(e) => {
              e.stopPropagation()
            }}
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden />
            Download
          </a>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation()
            }}
            onClick={handleCloseClick}
            className="inline-flex size-11 items-center justify-center rounded-md border border-border bg-muted text-foreground transition-colors hover:bg-muted/80 touch-manipulation md:size-10"
            aria-label="Close preview"
          >
            <X className="h-5 w-5 shrink-0" aria-hidden />
          </button>
        </div>
      </div>
      <div
        className="flex min-h-0 flex-1 cursor-default items-center justify-center p-4"
        onClick={handleBackdropClick}
      >
        <div
          className="max-h-[min(85dvh,calc(100dvh-6rem))] max-w-full touch-manipulation"
          onClick={handleImageAreaClick}
        >
          {isSvgFile(item.name) ? (
            // eslint-disable-next-line @next/next/no-img-element -- Next/Image skips or mishandles local SVGs
            <img
              src={fileUrl}
              alt={item.name}
              className="max-h-[min(85dvh,calc(100dvh-6rem))] w-auto max-w-full object-contain"
              decoding="async"
            />
          ) : (
            <Image
              src={fileUrl}
              alt={item.name}
              width={1600}
              height={1200}
              className="max-h-[min(85dvh,calc(100dvh-6rem))] w-auto max-w-full object-contain"
              sizes="100vw"
              priority
            />
          )}
        </div>
      </div>
    </div>
  )
}

export function FileBrowser({ fileRoot, currentPath }: { fileRoot?: string, currentPath?: string }) {
  const [itemsByKey, setItemsByKey] = useState<Map<string, UnifiedItem>>(new Map())
  const [error, setError] = useState<Error | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedItem, setSelectedItem] = useState<UnifiedItem | null>(null)
  const [touchPreviewItem, setTouchPreviewItem] = useState<UnifiedItem | null>(null)
  const [isCoarsePointer, setIsCoarsePointer] = useState(false)
  const [portalMounted, setPortalMounted] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setPortalMounted(true)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)")
    const apply = () => setIsCoarsePointer(mq.matches)
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [])


  const markItem = useCallback((key: string, updates: Partial<UnifiedItem>) => {
    setItemsByKey(prev => {
      const existing = prev.get(key)
      if (!existing) return prev
      const next = new Map(prev)
      next.set(key, { ...existing, ...updates })
      return next
    })
  }, [])

  const refreshFiles = useCallback(async () => {
    try {
      const url = currentPath ? `/api/files?path=${encodeURIComponent(currentPath)}` : '/api/files'
      const response = await fetch(url)
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to fetch files: ${response.status} ${errorText}`)
      }
      const data = await response.json()

      setItemsByKey(prev => {
        const next = new Map(prev)
        for (const f of data.files as Array<{ name: string; isDirectory: boolean; size: number }>) {
          if (!shouldShowFile(f.name)) continue
          const key = generateItemKey(f.name, f.size)
          const existing = next.get(key)
          const base: UnifiedItem = {
            key,
            name: f.name,
            size: f.size,
            isDirectory: f.isDirectory,
            url: currentPath ? `/uploads/${currentPath}/${f.name}` : `/uploads/${f.name}`,
            status: 'server',
            addedAt: existing?.addedAt ?? Date.now()
          }
          next.set(key, existing ? { ...existing, ...base, status: 'server', progress: undefined, error: undefined, file: undefined } : base)
        }
        return next
      })
      setError(null)
    } catch (e) {
      setError(e as Error)
    } finally {
      setIsLoading(false)
    }
  }, [currentPath])

  useEffect(() => {
    queueMicrotask(() => {
      void refreshFiles()
    })
  }, [refreshFiles])

  const handleAddFiles = useCallback((files: File[]) => {
    setItemsByKey(prev => {
      const next = new Map(prev)
      let offset = 0
      for (const file of files) {
        const key = generateItemKey(file.name, file.size)
        const existing = next.get(key)
        if (existing && (existing.status === 'server' || existing.status === 'idle' || existing.status === 'uploading')) {
          // skip duplicates while pending or already on server
          continue
        }
        next.set(key, {
          key,
          name: file.name,
          size: file.size,
          isDirectory: false,
          status: 'idle',
          progress: 0,
          file,
          addedAt: Date.now() + (offset++)
        })
      }
      return next
    })
  }, [])

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (!acceptedFiles || acceptedFiles.length === 0) return
    handleAddFiles(acceptedFiles)
  }, [handleAddFiles])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    noClick: true
  })

  const handleOpenPicker = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : []
    if (files.length === 0) return
    handleAddFiles(files)
    // reset input so selecting the same file again fires change
    e.currentTarget.value = ""
  }, [handleAddFiles])

  const uploadSingle = useCallback(async (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await fetch('/api/upload', { method: 'POST', body: formData })
    if (!response.ok) throw new Error('Upload failed')
  }, [])

  const handleUploadAll = useCallback(async () => {
    setIsUploading(true)
    const items = Array.from(itemsByKey.values())
    for (const item of items) {
      if (item.status === 'idle' || item.status === 'error') {
        markItem(item.key, { status: 'uploading', progress: 10 })
        try {
          await uploadSingle(item.file as File)
          markItem(item.key, { status: 'success', progress: 100 })
        } catch (e) {
          markItem(item.key, { status: 'error', error: (e as Error).message, progress: 0 })
        }
      }
    }
    await refreshFiles()
    setIsUploading(false)
  }, [itemsByKey, markItem, refreshFiles, uploadSingle])

  const handleClearAll = useCallback(() => {
    setItemsByKey(prev => {
      const next = new Map<string, UnifiedItem>()
      for (const item of prev.values()) {
        if (item.status === 'server') next.set(item.key, item)
      }
      return next
    })
  }, [])

  const visibleItems = useMemo(() => {
    const all = Array.from(itemsByKey.values())
    const pendings = all.filter(i => i.status !== 'server').sort((a, b) => b.addedAt - a.addedAt)
    const servers = all.filter(i => i.status === 'server').sort((a, b) => b.addedAt - a.addedAt)
    return [...pendings, ...servers]
  }, [itemsByKey])

  const hasPendings = useMemo(() => visibleItems.some(i => i.status !== 'server'), [visibleItems])

  if (selectedItem && !selectedItem.isDirectory && selectedItem.status === 'server') {
    const fileUrl = selectedItem.url || `/uploads/${selectedItem.name}`
    return (
      <div className="flex-1 min-h-0 overflow-y-scroll space-y-6">
        <div className="mb-4">
          <button
            onClick={() => setSelectedItem(null)}
            className="text-blue-500 hover:underline flex items-center gap-2"
            aria-label="Back to file browser"
          >
            Back to file browser
          </button>
        </div>
        <div className="bg-card rounded-lg shadow-sm p-6">
          <h1 className="text-2xl font-bold mb-4">{selectedItem.name}</h1>
          <div className="space-y-4">
            <div className="text-muted-foreground">
              <p>Size: {formatFileSize(selectedItem.size)}</p>
            </div>
            <div className="flex gap-4">
              <a
                href={fileUrl}
                target="_blank"
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Open File
              </a>
              <a
                href={fileUrl}
                download
                className="bg-accent text-accent-foreground px-4 py-2 rounded-md hover:bg-accent/90 flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Download
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      {...getRootProps()}
      className={`relative w-full h-full bg-background rounded-lg border border-input ${isDragActive ? 'ring-2 ring-primary/40 bg-muted/40' : ''}`}
      aria-live="polite"
      role="status"
    >
      <input {...getInputProps()} className="hidden" />

      {/* Unified Header - Add Files or Pending Files Controls */}
      <div className="px-3 py-2 bg-muted/30 rounded-t-lg">
        {hasPendings ? (
          <div className="flex items-center justify-between gap-2 p-1">
            <div className="flex items-center gap-2 text-sm">
              <Upload className="w-4 h-4 text-muted-foreground" />
              <span className={`font-medium text-foreground ${isUploading ? 'loading-text' : ''}`}>
                {isUploading ? 'Uploading files...' : 'Pending files ready to upload'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleClearAll}
                disabled={isUploading}
                className="px-3 py-1 rounded-md bg-background/95 backdrop-blur-sm border border-input shadow-sm hover:bg-muted/80 disabled:opacity-50 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleUploadAll}
                disabled={isUploading}
                className="px-3 py-1 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 text-sm shadow-sm"
              >
                Upload
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={handleOpenPicker}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleOpenPicker() }}
            tabIndex={0}
            aria-label="Add files"
            className="w-full flex items-center gap-2 text-sm p-1"
          >
            <Upload className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium text-foreground">Add files…</span>
            <span className="text-muted-foreground ml-auto">Choose</span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileInputChange}
          aria-hidden="true"
        />
      </div>

      {isLoading ? (
        <div className="p-4 text-center">
          <p>Loading files...</p>
          <p className="text-sm text-muted-foreground mt-2">Scanning local upload directory</p>
        </div>
      ) : error ? (
        <div className="p-4 text-destructive">
          <h2 className="text-lg font-semibold mb-2">Error Loading Files</h2>
          <p>Failed to read uploads directory. Please ensure the uploads folder exists and has proper permissions.</p>
        </div>
      ) : (
        <div className="flex flex-col">
          {visibleItems.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              <p>No files yet</p>
              <p className="text-sm mt-2">Use &quot;Add files…&quot; or drag and drop anywhere on this panel</p>
            </div>
          ) : (
            visibleItems.map((item) => (
              item.isDirectory ? (
                <Link
                  key={item.key}
                  href={currentPath ? `/browse/${currentPath}/${item.name}` : `/browse/${item.name}`}
                  className="w-full flex items-center p-4 hover:bg-muted/50 transition-colors gap-4 border-b border-border/50 last:border-b-0"
                >
                  <span className="text-muted-foreground">
                    <Folder className="w-4 h-4" />
                  </span>
                  <div className="flex-1 truncate">{item.name}</div>
                </Link>
              ) : (
                <UnifiedFileItem
                  key={item.key}
                  item={item}
                  isCoarsePointer={isCoarsePointer}
                  onImageTouchPreview={setTouchPreviewItem}
                  onOpen={() => {
                    if (item.status === 'server') setSelectedItem(item)
                  }}
                />
              )
            ))
          )}
        </div>
      )}

      {isDragActive && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-primary-foreground">
          <div className="px-3 py-1 rounded-md bg-primary/80">Drop files to add</div>
        </div>
      )}

      <Breadcrumb fileRoot={fileRoot} currentPath={currentPath} />

      {portalMounted && touchPreviewItem
        ? createPortal(
            <ImageTouchPreviewModal
              item={touchPreviewItem}
              onClose={() => setTouchPreviewItem(null)}
            />,
            document.body,
          )
        : null}
    </div>
  )
}

const UnifiedFileItem = ({
  item,
  onOpen,
  isCoarsePointer,
  onImageTouchPreview,
}: {
  item: UnifiedItem
  onOpen: () => void
  isCoarsePointer: boolean
  onImageTouchPreview: (item: UnifiedItem) => void
}) => {
  const isPending = item.status !== 'server'
  const isImage = isImageFile(item.name)
  const useTouchImagePreview = isImage && isCoarsePointer && !isPending

  const className = `w-full flex items-center p-4 transition-colors gap-4 text-left border-b border-border/50 last:border-b-0 ${isPending ? 'opacity-60' : 'hover:bg-muted/50 active:bg-muted/50'}`

  const handleClick = () => {
    if (isPending) return
    if (useTouchImagePreview) {
      onImageTouchPreview(item)
      return
    }
    onOpen()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (isPending) return
    if (e.key !== "Enter" && e.key !== " ") return
    if (useTouchImagePreview) {
      onImageTouchPreview(item)
      return
    }
    onOpen()
  }

  const nameBlock = (
    <div className="flex min-w-0 flex-1 items-center">
      {(() => {
        const { name, ext } = splitFilename(item.name)
        return (
          <>
            <span className="truncate">{name}</span>
            <span className="text-muted-foreground">.{ext}</span>
          </>
        )
      })()}
    </div>
  )

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(className, isPending && "loading-text")}
      tabIndex={0}
      aria-label={
        isPending
          ? `${item.name} pending`
          : useTouchImagePreview
            ? `Preview ${item.name}`
            : `Open ${item.name}`
      }
      onKeyDown={handleKeyDown}
    >
      <span className="text-muted-foreground">
        {isImageFile(item.name) ? (
          <LucideImage className="w-4 h-4" />
        ) : (
          <FileIcon className="w-4 h-4" />
        )}
      </span>
      {isImage && !useTouchImagePreview ? (
        <HoverCard>
          <HoverCardTrigger asChild>{nameBlock}</HoverCardTrigger>
          <HoverCardContent className="w-80">
            {item.url && (
              <Image
                src={item.url}
                alt={item.name}
                width={320}
                height={240}
                className="mx-auto max-h-48 rounded-md object-contain"
              />
            )}
          </HoverCardContent>
        </HoverCard>
      ) : (
        nameBlock
      )}

      <div className="flex items-center gap-3">
        {isPending && (
          <div className={cn(
            "text-xs rounded-md px-2 py-0.5 bg-muted",
          )}>
            <span className={cn(
              "dark:invert",
              (item.status === 'idle' || item.status === 'uploading') && 'loading-text',
              (item.status === 'success') && 'text-green-500',
              (item.status === 'error') && 'text-red-500'
            )}>
              {item.status === 'idle' && 'Pending'}
              {item.status === 'uploading' && 'Uploading'}
              {item.status === 'success' && 'Success'}
              {item.status === 'error' && 'Error'}
            </span>
          </div>
        )}
        <span className="text-sm text-muted-foreground whitespace-nowrap">
          {formatFileSize(item.size)}
        </span>
      </div>
    </button>
  )
}