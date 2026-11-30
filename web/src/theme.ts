import { createTheme } from '@mui/material/styles'

// Palette taken from the Red Dragon card: vellum, gilt, ink and dragon red.
export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#e6c867', contrastText: '#2b1d12' },
    secondary: { main: '#b3301f' },
    background: { default: '#140e09', paper: '#efe0bd' },
    text: { primary: '#efe0bd' },
  },
  typography: {
    fontFamily: "'EB Garamond', Georgia, serif",
    fontSize: 16,
    h1: { fontFamily: "'UnifrakturMaguntia', serif" },
    h2: { fontFamily: "'UnifrakturMaguntia', serif" },
    h3: { fontFamily: "'UnifrakturMaguntia', serif" },
    button: { fontFamily: "'Uncial Antiqua', serif", textTransform: 'none' },
  },
  shape: { borderRadius: 8 },
})

// The login card is a vellum-coloured panel, so its fields need dark ink instead of the page's light text.
export const vellumTheme = createTheme(theme, {
  palette: {
    mode: 'light',
    primary: { main: '#8e2318', contrastText: '#f6ebcf' },
    text: { primary: '#2b1d12', secondary: '#5c3f0e' },
    background: { paper: '#efe0bd' },
  },
})

/** The smooth green "poker table" felt used behind every screen. */
export const TABLE_BACKGROUND = 'radial-gradient(ellipse at 50% 40%, #2c4a2f 0%, #17291a 60%, #0c150d 100%)'
