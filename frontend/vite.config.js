import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // Vendor chunks by package path. Packages shared by the charts
        // libraries (react, react-is, ...) must land in vendor-react, not
        // vendor-charts, or the landing page would also download the charts.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'vendor-react'
          if (/node_modules[\\/](@reduxjs|react-redux|redux|redux-persist|redux-thunk|reselect|immer)[\\/]/.test(id)) return 'vendor-redux'
          if (/node_modules[\\/](chart\.js|react-chartjs-2|recharts|d3-[^\\/]+|victory-vendor)[\\/]/.test(id)) return 'vendor-charts'
          if (/node_modules[\\/]lucide-react[\\/]/.test(id)) return 'vendor-icons'
          return undefined
        }
      }
    }
  }
})
