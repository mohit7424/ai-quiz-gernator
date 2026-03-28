import { Fragment } from 'react'
import { cn } from '@/lib/utils'

type Segment =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string; language?: string }

interface RichQuestionContentProps {
  text: string
  images?: string[]
  className?: string
  compact?: boolean
  showImages?: boolean
}

function cleanLegacyCodeLine(raw: string) {
  return raw
    .replace(/^[`'"\u2018\u2019\u201C\u201D\s]+/, '')
    .replace(/[`'"\u2018\u2019\u201C\u201D\s]+$/, '')
    .trimEnd()
}

function isLikelyCodeLine(raw: string) {
  const value = cleanLegacyCodeLine(raw)
  if (!value) return false

  if (/[{}();=<>\[\]]|::|->|=>/.test(value)) return true
  if (/^#include\b/i.test(value)) return true

  return /^(if|else|for|while|switch|case|int|float|double|char|bool|string|long|short|public|private|class|def|function|return|printf|scanf|cout|cin|console\.log|System\.out)\b/i.test(value)
}

function splitLegacyCodeBlocks(input: string): Segment[] {
  const lines = input.split('\n')
  const segments: Segment[] = []
  let textBuffer: string[] = []

  const flushText = () => {
    if (textBuffer.length === 0) return
    const merged = textBuffer.join('\n').trim()
    if (merged) {
      segments.push({ type: 'text', value: merged })
    }
    textBuffer = []
  }

  let index = 0
  while (index < lines.length) {
    const current = lines[index]
    const normalizedCurrent = current.trim().toLowerCase()
    const starterLooksLikeCodeIntro = /code snippet|following code|program snippet|given code/.test(normalizedCurrent)

    if (starterLooksLikeCodeIntro) {
      textBuffer.push(current)
      let probe = index + 1
      const codeLines: string[] = []

      while (probe < lines.length) {
        const candidate = lines[probe]
        const candidateTrimmed = candidate.trim()
        const cleanCandidate = cleanLegacyCodeLine(candidateTrimmed)

        if (!candidateTrimmed) {
          if (codeLines.length > 0) {
            break
          }
          probe += 1
          continue
        }

        if (codeLines.length > 0 && cleanCandidate.endsWith('?') && !isLikelyCodeLine(candidate)) {
          break
        }

        if (!isLikelyCodeLine(candidate)) {
          break
        }

        codeLines.push(cleanCandidate)
        probe += 1
      }

      if (codeLines.length >= 1) {
        flushText()
        segments.push({ type: 'code', value: codeLines.join('\n'), language: undefined })
        index = probe
        continue
      }
    }

    const next = lines[index + 1]
    if (isLikelyCodeLine(current) && next && isLikelyCodeLine(next)) {
      flushText()
      const codeLines: string[] = []
      let probe = index

      while (probe < lines.length && isLikelyCodeLine(lines[probe])) {
        codeLines.push(cleanLegacyCodeLine(lines[probe]))
        probe += 1
      }

      segments.push({ type: 'code', value: codeLines.join('\n'), language: undefined })
      index = probe
      continue
    }

    textBuffer.push(current)
    index += 1
  }

  flushText()
  return segments.length > 0 ? segments : [{ type: 'text', value: input }]
}

function splitCodeFences(input: string): Segment[] {
  const segments: Segment[] = []
  const normalized = input.replace(/\r\n/g, '\n')
  const fenceRegex = /```([a-zA-Z0-9_+-]*)?\n?([\s\S]*?)```/g

  let cursor = 0
  let match: RegExpExecArray | null = fenceRegex.exec(normalized)

  while (match) {
    const [fullMatch, language, code] = match
    const matchStart = match.index

    if (matchStart > cursor) {
      segments.push({ type: 'text', value: normalized.slice(cursor, matchStart) })
    }

    segments.push({
      type: 'code',
      value: code.trimEnd(),
      language: language || undefined,
    })

    cursor = matchStart + fullMatch.length
    match = fenceRegex.exec(normalized)
  }

  if (cursor < normalized.length) {
    segments.push({ type: 'text', value: normalized.slice(cursor) })
  }

  if (segments.length === 0) {
    return splitLegacyCodeBlocks(normalized)
  }

  return segments
}

export function RichQuestionContent({ text, images = [], className, compact = false, showImages = true }: RichQuestionContentProps) {
  const segments = splitCodeFences(text || '')
  const validImages = Array.isArray(images)
    ? images.filter((imageUrl) => typeof imageUrl === 'string' && imageUrl.trim().length > 0)
    : []

  return (
    <div className={cn('space-y-4', className)}>
      <div className={cn(compact ? 'space-y-2' : 'space-y-3')}>
        {segments.map((segment, index) => {
          if (segment.type === 'text') {
            const content = segment.value.trim()
            if (!content) return null

            return (
              <p key={`text-${index}`} className={cn('whitespace-pre-wrap leading-relaxed', compact ? 'text-sm font-medium' : 'text-base')}>
                {content}
              </p>
            )
          }

          return (
            <Fragment key={`code-${index}`}>
              <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950 text-slate-100 shadow-inner">
                {segment.language ? (
                  <div className="border-b border-slate-700 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    {segment.language}
                  </div>
                ) : null}
                <pre className={cn('overflow-x-auto p-3 font-mono text-xs', compact ? 'max-h-48' : 'max-h-64')}>
                  <code>{segment.value}</code>
                </pre>
              </div>
            </Fragment>
          )
        })}
      </div>

      {showImages && validImages.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {validImages.map((imageUrl, index) => (
            <div key={`${imageUrl}-${index}`} className="overflow-hidden rounded-xl border bg-muted/30">
              <img
                src={imageUrl}
                alt={`Question reference ${index + 1}`}
                className="h-auto max-h-72 w-full object-contain bg-background"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
