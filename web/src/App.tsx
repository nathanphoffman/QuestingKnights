import { CssBaseline, ThemeProvider } from '@mui/material'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RequireAuth from './auth/RequireAuth'
import ActionGlyphSprite from './components/ActionCard/ActionGlyphSprite'
import GlyphSprite from './components/MonsterCard/GlyphSprite'
import AuthPage from './pages/AuthPage'
import TablePage from './pages/TablePage'
import { theme } from './theme'

const queryClient = new QueryClient()

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        {/* Icons used by every card; rendered once for the whole page. */}
        <GlyphSprite />
        <ActionGlyphSprite />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route element={<RequireAuth />}>
              <Route path="/" element={<TablePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
