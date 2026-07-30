import { useWorkspaceStore } from '@/store/workspaceStore'
import { cn } from '@/lib/utils'

const TIMEFRAMES = [
  { value: '1', label: '1m' },
  { value: '5', label: '5m' },
  { value: '15', label: '15m' },
  { value: '30', label: '30m' },
  { value: '60', label: '1h' },
  { value: '120', label: '2h' },
  { value: '240', label: '4h' },
  { value: 'D', label: '1D' },
  { value: 'W', label: '1W' },
  { value: 'M', label: '1M' },
]

const CHART_TYPES = [
  { value: 'candlestick', label: 'Candles' },
  { value: 'line', label: 'Line' },
  { value: 'area', label: 'Area' },
  { value: 'ohlc', label: 'OHLC' },
] as const

export function Toolbar() {
  const { timeframe, setTimeframe, chartType, setChartType } = useWorkspaceStore()
  
  return (
    <div className="h-12 border-b border-zinc-800 bg-zinc-900/50 flex items-center px-4 gap-4">
      {/* Chart Type Selector */}
      <div className="flex items-center gap-1 bg-zinc-800/50 rounded-lg p-1">
        {CHART_TYPES.map((type) => (
          <button
            key={type.value}
            onClick={() => setChartType(type.value)}
            className={cn(
              'px-3 py-1.5 text-sm font-medium rounded-md transition-colors',
              chartType === type.value
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700'
            )}
          >
            {type.label}
          </button>
        ))}
      </div>
      
      <div className="w-px h-6 bg-zinc-700" />
      
      {/* Timeframe Selector */}
      <div className="flex items-center gap-1 bg-zinc-800/50 rounded-lg p-1">
        {TIMEFRAMES.map((tf) => (
          <button
            key={tf.value}
            onClick={() => setTimeframe(tf.value)}
            className={cn(
              'px-3 py-1.5 text-sm font-medium rounded-md transition-colors min-w-[40px]',
              timeframe === tf.value
                ? 'bg-blue-600 text-white'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700'
            )}
          >
            {tf.label}
          </button>
        ))}
      </div>
      
      <div className="w-px h-6 bg-zinc-700" />
      
      {/* Indicators Button (placeholder for future) */}
      <button className="px-3 py-1.5 text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md transition-colors">
        Indicators
      </button>
      
      {/* Compare Button (placeholder for future) */}
      <button className="px-3 py-1.5 text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md transition-colors">
        Compare
      </button>
      
      <div className="flex-1" />
      
      {/* Fullscreen Button */}
      <button className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
        </svg>
      </button>
      
      {/* Settings Button */}
      <button className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>
    </div>
  )
}
