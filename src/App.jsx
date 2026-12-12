import './App.css';
import Inicio from './components/Inicio';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { BrowserRouter } from 'react-router';

function App() {
  const theme = createTheme({
    palette: {
      mode: 'light',
      primary: { main: '#D3382B' },
      secondary: { main: '#3F7A52' },
      background: {
        default: '#E4E8D6',
        paper: '#FFF8E1',
      },
      text: {
        primary: '#1A1A1A',
        secondary: 'rgba(26,26,26,0.68)',
      },
    },
    typography: {
      fontFamily: 'var(--font-ui)',
      fontSize: 14,
      h1: { fontFamily: 'var(--font-display)' },
      h2: { fontFamily: 'var(--font-display)' },
      h6: { fontFamily: 'var(--font-display)' },
    },
  });

  return (
    <ThemeProvider theme={theme}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Inicio />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;