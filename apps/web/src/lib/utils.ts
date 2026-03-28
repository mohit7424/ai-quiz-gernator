import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Get color classes for difficulty levels
 * Easy: green, Medium: yellow, Hard: red
 */
export function getDifficultyColor(difficulty?: string): string {
  const level = difficulty?.toLowerCase()
  switch (level) {
    case 'easy':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    case 'medium':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
    case 'hard':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
  }
}

/**
 * Get color classes for mastery score
 * High (80+): primary brand color, Medium (50-79): secondary, Low (<50): accent/red
 */
export function getMasteryColor(mastery: number): string {
  if (mastery >= 80) return 'text-primary dark:text-primary'
  if (mastery >= 50) return 'text-blue-600 dark:text-blue-400'
  return 'text-red-600 dark:text-red-400'
}

/**
 * Format percentage value
 */
export function formatPercent(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) return '0%'
  return `${Math.round(value)}%`
}

/**
 * Get grade and color based on score
 */
export function getScoreGrade(score: number, total: number): { label: string; color: string } {
  if (!total || isNaN(score)) return { label: 'N/A', color: 'text-muted-foreground' }
  const percentage = (score / total) * 100
  if (percentage >= 90) return { label: 'A+', color: 'text-green-600 dark:text-green-400' }
  if (percentage >= 80) return { label: 'A', color: 'text-green-600 dark:text-green-400' }
  if (percentage >= 70) return { label: 'B', color: 'text-blue-600 dark:text-blue-400' }
  if (percentage >= 60) return { label: 'C', color: 'text-yellow-600 dark:text-yellow-400' }
  if (percentage >= 50) return { label: 'D', color: 'text-orange-600 dark:text-orange-400' }
  return { label: 'F', color: 'text-red-600 dark:text-red-400' }
}
