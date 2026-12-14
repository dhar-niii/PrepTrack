import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ExamProvider } from './context/ExamContext';
import { StudentDataProvider } from './context/StudentDataContext';
import App from './App';
import './styles/variables.css';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ExamProvider>
          <StudentDataProvider>
            <App />
          </StudentDataProvider>
        </ExamProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
