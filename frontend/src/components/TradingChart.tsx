import { useEffect, useRef, useCallback } from 'react'
import { createChart, IChartApi, ISeriesApi, CandlestickData, LineData, AreaData, OhlcData, ColorType, UTCTimestamp } from 'lightweight-charts'
import { useWorkspaceStore } from '@/store/workspaceStore'

// Generate mock candlestick data for demonstration
function generateMockData(symbol: string, days: number = 500): CandlestickData[] {
  const data: CandlestickData[] = []
  const basePrice = symbol === 'AAPL' ? 175 : symbol === 'MSFT' ? 375 : symbol === 'GOOGL' ? 140 : symbol === 'NVDA' ? 850 : 250
  
  let currentDate = new Date()
  currentDate.setDate(currentDate.getDate() - days)
  
  let price = basePrice * (0.8 + Math.random() * 0.4)
  
  for (let i = 0; i < days; i++) {
    const volatility = 0.02 + Math.random() * 0.03
    const change = price * volatility * (Math.random() - 0.5)
    const open = price
    const close = price + change
    const high = Math.max(open, close) * (1 + Math.random() * 0.01)
    const low = Math.min(open, close) * (1 - Math.random() * 0.01)
    
    data.push({
      time: (currentDate.getTime() / 1000) as UTCTimestamp,
      open,
      high,
      low,
      close,
    })
    
    price = close
    currentDate.setDate(currentDate.getDate() + 1)
  }
  
  return data
}

// Generate mock volume data
function generateVolumeData(candleData: CandlestickData[]): { time: UTCTimestamp; value: number; color: string }[] {
  return candleData.map((candle) => ({
    time: candle.time,
    value: Math.random() * 100000000 + 20000000,
    color: candle.close >= candle.open ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.5)',
  }))
}

export function TradingChart() {
  const chartContainerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const mainSeriesRef = useRef<ISeriesApi<'Candlestick' | 'Line' | 'Area' | 'OHLC'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  
  const { selectedSymbol, chartType, timeframe } = useWorkspaceStore()
  
  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return
    
    // Create chart with TradingView-like styling
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#0a0a0a' },
        textColor: '#a3a3a3',
      },
      grid: {
        vertLines: { color: '#1f1f1f' },
        horzLines: { color: '#1f1f1f' },
      },
      crosshair: {
        mode: 1, // CrosshairMode.Normal
        vertLine: {
          color: '#404040',
          width: 1,
          style: 3, // LineStyle.Dashed
          labelBackgroundColor: '#262626',
        },
        horzLine: {
          color: '#404040',
          width: 1,
          style: 3, // LineStyle.Dashed
          labelBackgroundColor: '#262626',
        },
      },
      rightPriceScale: {
        borderColor: '#262626',
        scaleMargins: {
          top: 0.1,
          bottom: 0.2, // Space for volume
        },
      },
      timeScale: {
        borderColor: '#262626',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
    })
    
    chartRef.current = chart
    
    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chart) {
        chart.applyOptions({ 
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        })
      }
    }
    
    window.addEventListener('resize', handleResize)
    
    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
    }
  }, [])
  
  // Update series when chartType or symbol changes
  useEffect(() => {
    if (!chartRef.current || !selectedSymbol) return
    
    const chart = chartRef.current
    
    // Remove existing series
    if (mainSeriesRef.current) {
      chart.removeSeries(mainSeriesRef.current)
    }
    if (volumeSeriesRef.current) {
      chart.removeSeries(volumeSeriesRef.current)
    }
    
    // Generate data
    const candleData = generateMockData(selectedSymbol)
    const volumeData = generateVolumeData(candleData)
    
    // Create main series based on chartType
    let series: ISeriesApi<'Candlestick' | 'Line' | 'Area' | 'OHLC'>
    
    switch (chartType) {
      case 'line':
        series = chart.addLineSeries({
          color: '#3b82f6',
          lineWidth: 2,
          priceLineVisible: true,
          lastValueVisible: true,
          priceLineSource: 0,
        })
        series.setData(candleData.map(d => ({ time: d.time, value: d.close }) as LineData))
        break
        
      case 'area':
        series = chart.addAreaSeries({
          lineColor: '#3b82f6',
          topColor: 'rgba(59, 130, 246, 0.3)',
          bottomColor: 'rgba(59, 130, 246, 0.0)',
          lineWidth: 2,
          priceLineVisible: true,
          lastValueVisible: true,
        })
        series.setData(candleData.map(d => ({ time: d.time, value: d.close }) as AreaData))
        break
        
      case 'ohlc':
        series = chart.addBarSeries({
          upColor: '#22c55e',
          downColor: '#ef4444',
          thinBars: true,
          priceLineVisible: true,
          lastValueVisible: true,
        })
        series.setData(candleData as unknown as OhlcData[])
        break
        
      default: // candlestick
        series = chart.addCandlestickSeries({
          upColor: '#22c55e',
          downColor: '#ef4444',
          borderUpColor: '#22c55e',
          borderDownColor: '#ef4444',
          wickUpColor: '#22c55e',
          wickDownColor: '#ef4444',
          priceLineVisible: true,
          lastValueVisible: true,
        })
        series.setData(candleData)
    }
    
    mainSeriesRef.current = series
    
    // Add volume series
    const volumeSeries = chart.addHistogramSeries({
      color: '#262626',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: '', // Overlay on main chart
      scaleMargins: {
        top: 0.85, // Push to bottom
        bottom: 0,
      },
    })
    
    volumeSeries.setData(volumeData)
    volumeSeriesRef.current = volumeSeries
    
    // Fit content
    chart.timeScale().fitContent()
    
  }, [selectedSymbol, chartType])
  
  return (
    <div 
      ref={chartContainerRef} 
      className="w-full h-full chart-container"
      style={{ minHeight: '400px' }}
    />
  )
}
