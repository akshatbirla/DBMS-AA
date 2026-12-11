import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { PersonProvider } from './context/PersonContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <PersonProvider>
          <AppRoutes />
          <Toaster position="top-right" />
        </PersonProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
