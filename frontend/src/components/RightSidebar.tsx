import { useWorkspaceStore, formatPrice, formatPercent, formatVolume } from '@/store/workspaceStore'
import { Star, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

// Mock data - in production this would come from API
const STOCK_DETAILS: Record<string, { sector: string; industry: string; marketCap: number; pe: number; eps: number; dividend: number; beta: number; week52High: number; week52Low: number; avgVolume: number }> = {
  'AAPL': { sector: 'Technology', industry: 'Consumer Electronics', marketCap: 2.78e12, pe: 28.5, eps: 6.27, dividend: 0.96, beta: 1.24, week52High: 199.62, week52Low: 164.08, avgVolume: 58420000 },
  'MSFT': { sector: 'Technology', industry: 'Software', marketCap: 2.81e12, pe: 35.2, eps: 10.76, dividend: 3.00, beta: 0.89, week52High: 384.30, week52Low: 309.45, avgVolume: 22150000 },
  'GOOGL': { sector: 'Technology', industry: 'Internet Content', marketCap: 1.78e12, pe: 24.8, eps: 5.72, dividend: 0, beta: 1.05, week52High: 153.78, week52Low: 121.46, avgVolume: 25340000 },
  'AMZN': { sector: 'Consumer Cyclical', industry: 'Internet Retail', marketCap: 1.85e12, pe: 62.4, eps: 2.86, dividend: 0, beta: 1.15, week52High: 189.77, week52Low: 139.52, avgVolume: 41230000 },
  'NVDA': { sector: 'Technology', industry: 'Semiconductors', marketCap: 2.16e12, pe: 72.3, eps: 12.11, dividend: 0.16, beta: 1.68, week52High: 974.00, week52Low: 403.25, avgVolume: 48920000 },
  'TSLA': { sector: 'Consumer Cyclical', industry: 'Auto Manufacturers', marketCap: 7.89e11, pe: 45.2, eps: 5.50, dividend: 0, beta: 2.31, week52High: 299.29, week52Low: 152.37, avgVolume: 112450000 },
  'META': { sector: 'Technology', industry: 'Internet Content', marketCap: 1.29e12, pe: 29.4, eps: 17.21, dividend: 0, beta: 1.18, week52High: 531.49, week52Low: 279.43, avgVolume: 18920000 },
}

const DEFAULT_STATS = { sector: 'N/A', industry: 'N/A', marketCap: 0, pe: 0, eps: 0, dividend: 0, beta: 0, week52High: 0, week52Low: 0, avgVolume: 0 }

export function RightSidebar() {
  const { selectedSymbol, watchlist, rightSidebarOpen, toggleRightSidebar, removeFromWatchlist, addToWatchlist } = useWorkspaceStore()
  
  const stock = watchlist.find(s => s.symbol === selectedSymbol)
  const stats = selectedSymbol ? (STOCK_DETAILS[selectedSymbol] || DEFAULT_STATS) : DEFAULT_STATS
  
  if (!rightSidebarOpen) {
    return (
      <div className="w-12 border-l border-zinc-800 bg-zinc-900/50 flex flex-col items-center py-4 gap-2">
        <button
          onClick={toggleRightSidebar}
          className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md transition-colors"
          title="Show sidebar"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>
    )
  }
  
  return (
    <div className="w-80 border-l border-zinc-800 bg-zinc-900/50 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="h-12 border-b border-zinc-800 flex items-center justify-between px-4">
        <span className="font-semibold text-zinc-100">Company Stats</span>
        <button
          onClick={toggleRightSidebar}
          className="p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-md transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {selectedSymbol && stock ? (
          <>
            {/* Stock Header */}
            <div className="mb-4 pb-4 border-b border-zinc-800">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h2 className="text-xl font-bold text-zinc-100">{selectedSymbol}</h2>
                  <p className="text-sm text-zinc-400">{stock.name}</p>
                </div>
                <button
                  onClick={() => {
                    const isInWatchlist = watchlist.some(s => s.symbol === selectedSymbol)
                    if (isInWatchlist) {
                      removeFromWatchlist(selectedSymbol)
                    } else {
                      addToWatchlist({ ...stock, price: stock.price, change: stock.change, changePercent: stock.changePercent, volume: stock.volume })
                    }
                  }}
                  className={cn(
                    'p-2 rounded-md transition-colors',
                    watchlist.some(s => s.symbol === selectedSymbol)
                      ? 'text-yellow-500 bg-yellow-500/10'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                  )}
                >
                  <Star className="w-4 h-4" fill={watchlist.some(s => s.symbol === selectedSymbol) ? 'currentColor' : 'none'} />
                </button>
              </div>
              
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-zinc-100">${formatPrice(stock.price)}</span>
                <span className={cn(
                  'text-sm font-medium',
                  stock.change >= 0 ? 'text-green-500' : 'text-red-500'
                )}>
                  {formatPercent(stock.changePercent)}
                </span>
              </div>
            </div>
            
            {/* Statistics Grid */}
            <div className="space-y-3">
              <StatRow label="Sector" value={stats.sector} />
              <StatRow label="Industry" value={stats.industry} />
              <StatRow label="Market Cap" value={formatMarketCap(stats.marketCap)} />
              <StatRow label="P/E Ratio" value={stats.pe.toFixed(2)} />
              <StatRow label="EPS" value={`$${stats.eps.toFixed(2)}`} />
              <StatRow label="Dividend Yield" value={stats.dividend > 0 ? `${((stats.dividend / stats.pe) * 100).toFixed(2)}%` : 'N/A'} />
              <StatRow label="Beta" value={stats.beta.toFixed(2)} />
              <StatRow label="52 Week High" value={`$${stats.week52High.toFixed(2)}`} />
              <StatRow label="52 Week Low" value={`$${stats.week52Low.toFixed(2)}`} />
              <StatRow label="Avg Volume" value={formatVolume(stats.avgVolume)} />
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-zinc-500">
            Select a symbol to view details
          </div>
        )}
      </div>
    </div>
  )
}

function StatRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-zinc-800/50 last:border-b-0">
      <span className="text-sm text-zinc-400">{label}</span>
      <span className="text-sm font-medium text-zinc-100">{value}</span>
    </div>
  )
}

function formatMarketCap(cap: number): string {
  if (cap >= 1e12) return `$${(cap / 1e12).toFixed(2)}T`
  if (cap >= 1e9) return `$${(cap / 1e9).toFixed(2)}B`
  if (cap >= 1e6) return `$${(cap / 1e6).toFixed(2)}M`
  return `$${cap.toFixed(2)}`
}
