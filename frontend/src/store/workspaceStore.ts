import { create } from 'zustand'

export interface StockSymbol {
  symbol: string
  name: string
  exchange: string
}

export interface WatchlistItem {
  symbol: string
  name: string
  price: number
  change: number
  changePercent: number
  volume: number
}

interface WorkspaceState {
  selectedSymbol: string | null
  watchlist: WatchlistItem[]
  timeframe: string
  chartType: 'candlestick' | 'line' | 'area' | 'ohlc'
  rightSidebarOpen: boolean
  bottomPanelTab: 'analysis' | 'news' | 'journal' | 'alerts'
  bottomPanelHeight: number
  
  // Actions
  setSelectedSymbol: (symbol: string | null) => void
  setWatchlist: (items: WatchlistItem[]) => void
  addToWatchlist: (item: WatchlistItem) => void
  removeFromWatchlist: (symbol: string) => void
  setTimeframe: (timeframe: string) => void
  setChartType: (chartType: 'candlestick' | 'line' | 'area' | 'ohlc') => void
  toggleRightSidebar: () => void
  setBottomPanelTab: (tab: 'analysis' | 'news' | 'journal' | 'alerts') => void
  setBottomPanelHeight: (height: number) => void
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  selectedSymbol: 'AAPL',
  watchlist: [
    { symbol: 'AAPL', name: 'Apple Inc.', price: 178.72, change: 2.35, changePercent: 1.33, volume: 52340000 },
    { symbol: 'MSFT', name: 'Microsoft Corp.', price: 378.91, change: -1.24, changePercent: -0.33, volume: 18920000 },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 141.80, change: 0.92, changePercent: 0.65, volume: 21450000 },
    { symbol: 'AMZN', name: 'Amazon.com Inc.', price: 178.25, change: 3.15, changePercent: 1.80, volume: 34560000 },
    { symbol: 'NVDA', name: 'NVIDIA Corp.', price: 875.28, change: 12.45, changePercent: 1.44, volume: 41230000 },
    { symbol: 'TSLA', name: 'Tesla Inc.', price: 248.50, change: -5.20, changePercent: -2.05, volume: 89450000 },
    { symbol: 'META', name: 'Meta Platforms Inc.', price: 505.95, change: 4.80, changePercent: 0.96, volume: 15670000 },
  ],
  timeframe: 'D',
  chartType: 'candlestick',
  rightSidebarOpen: true,
  bottomPanelTab: 'analysis',
  bottomPanelHeight: 300,
  
  setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol }),
  setWatchlist: (items) => set({ watchlist: items }),
  addToWatchlist: (item) => set((state) => ({ 
    watchlist: [...state.watchlist, item] 
  })),
  removeFromWatchlist: (symbol) => set((state) => ({ 
    watchlist: state.watchlist.filter(item => item.symbol !== symbol) 
  })),
  setTimeframe: (timeframe) => set({ timeframe }),
  setChartType: (chartType) => set({ chartType }),
  toggleRightSidebar: () => set((state) => ({ rightSidebarOpen: !state.rightSidebarOpen })),
  setBottomPanelTab: (tab) => set({ bottomPanelTab: tab }),
  setBottomPanelHeight: (height) => set({ bottomPanelHeight: height }),
}))
