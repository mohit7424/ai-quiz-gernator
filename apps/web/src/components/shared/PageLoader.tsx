import { Skeleton } from '@/components/ui/skeleton'

type PageLoaderVariant =
  | 'default'
  | 'auth'
  | 'dashboard'
  | 'list'
  | 'analysis'
  | 'quiz'
  | 'form'

interface PageLoaderProps {
  variant?: PageLoaderVariant
}

function HeaderSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex-1 p-4 space-y-6">
      <HeaderSkeleton />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-56 rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
      <Skeleton className="h-56 rounded-xl" />
    </div>
  )
}

function ListSkeleton() {
  return (
    <div className="flex-1 p-4 space-y-6">
      <HeaderSkeleton />
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-8 w-28 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-44 rounded-xl" />
        ))}
      </div>
    </div>
  )
}

function AnalysisSkeleton() {
  return (
    <div className="flex-1 p-4 space-y-6">
      <HeaderSkeleton />
      <Skeleton className="h-52 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  )
}

function QuizSkeleton() {
  return (
    <div className="flex-1 p-4 space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-44" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-2 w-full rounded-full" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-80 rounded-xl" />
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>
    </div>
  )
}

function FormSkeleton() {
  return (
    <div className="flex-1 p-4 space-y-6">
      <HeaderSkeleton />
      <Skeleton className="h-24 rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
      </div>
    </div>
  )
}

function AuthSkeleton() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <Skeleton className="h-10 w-36 mx-auto" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  )
}

export function PageLoader({ variant = 'default' }: PageLoaderProps) {
  if (variant === 'dashboard') return <DashboardSkeleton />
  if (variant === 'list') return <ListSkeleton />
  if (variant === 'analysis') return <AnalysisSkeleton />
  if (variant === 'quiz') return <QuizSkeleton />
  if (variant === 'form') return <FormSkeleton />
  if (variant === 'auth') return <AuthSkeleton />

  return (
    <div className="flex-1 p-4 space-y-6">
      <HeaderSkeleton />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-28 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
      <Skeleton className="h-48 rounded-xl" />
    </div>
  )
}

export function CardLoader({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-20 rounded-xl" />
      ))}
    </div>
  )
}
