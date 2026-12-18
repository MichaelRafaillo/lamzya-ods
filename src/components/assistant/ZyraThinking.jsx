import { useEffect, useState } from 'react'
import { AI_ASSISTANT } from '../../constants/aiAssistant'

const PHASES = [
  'Thinking',
  'Reading your question',
  'Checking live data',
  'Putting it together',
]

/**
 * ChatGPT-style animated thinking state while Zyra waits on the API.
 */
export default function ZyraThinking({ label }) {
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const phaseTimer = window.setInterval(() => {
      setPhaseIndex((prev) => (prev + 1) % PHASES.length)
    }, 2200)

    const clockTimer = window.setInterval(() => {
      setElapsed((prev) => prev + 1)
    }, 1000)

    return () => {
      window.clearInterval(phaseTimer)
      window.clearInterval(clockTimer)
    }
  }, [])

  const phase = label || PHASES[phaseIndex]

  return (
    <div className="flex gap-3" role="status" aria-live="polite" aria-label={`${AI_ASSISTANT.name} is thinking`}>
      <div className="relative mt-0.5 h-8 w-8 shrink-0" aria-hidden="true">
        <span className="absolute inset-0 rounded-xl bg-slate-900/15 dark:bg-slate-100/15 animate-ping" />
        <span className="absolute inset-0 rounded-xl bg-gradient-to-br from-slate-700 via-slate-900 to-slate-600 dark:from-slate-200 dark:via-white dark:to-slate-400 opacity-90 zyra-think-spin" />
        <span className="absolute inset-[3px] rounded-[10px] bg-white dark:bg-slate-800 flex items-center justify-center">
          <span className="h-2 w-2 rounded-full bg-slate-900 dark:bg-slate-100 zyra-think-pulse" />
        </span>
      </div>

      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {AI_ASSISTANT.name}
          </span>
          <span className="text-[11px] text-slate-400 tabular-nums">{elapsed}s</span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 dark:border-slate-600/80 bg-white/80 dark:bg-slate-800/80 px-3 py-1.5 shadow-sm backdrop-blur-sm">
          <span className="relative flex h-3.5 w-3.5 items-center justify-center" aria-hidden="true">
            <span className="absolute inset-0 rounded-full border-2 border-slate-300 dark:border-slate-500 border-t-slate-800 dark:border-t-slate-100 zyra-think-spin-fast" />
          </span>
          <span
            key={phase}
            className="text-sm text-slate-600 dark:text-slate-300 zyra-think-fade"
          >
            {phase}
            <span className="zyra-think-ellipsis" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3 space-y-2 max-w-md" aria-hidden="true">
          <div className="h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-700/80 overflow-hidden">
            <div className="h-full w-2/3 rounded-full zyra-think-shimmer" />
          </div>
          <div className="h-2.5 w-5/6 rounded-full bg-slate-200/70 dark:bg-slate-700/70 overflow-hidden">
            <div className="h-full w-1/2 rounded-full zyra-think-shimmer [animation-delay:120ms]" />
          </div>
          <div className="h-2.5 w-2/3 rounded-full bg-slate-200/60 dark:bg-slate-700/60 overflow-hidden">
            <div className="h-full w-3/5 rounded-full zyra-think-shimmer [animation-delay:240ms]" />
          </div>
        </div>
      </div>
    </div>
  )
}
