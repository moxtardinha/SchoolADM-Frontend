import './App.css'

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom'

import Login from './components/Login'
import Home from './components/Home'

import Alunos from './pages/Alunos'
import Aprovacoes from './pages/Aprovacoes'
import Diretores from './pages/Diretores'
import Frequencias from './pages/Frequencias'
import Ocorrencias from './pages/Ocorrencias'
import Professores from './pages/Professores'
import ProfessoresTurmas from './pages/ProfessoresTurmas'
import Turmas from './pages/Turmas'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/home" element={<Home />} />

        <Route path="/alunos" element={<Alunos />} />

        <Route path="/aprovacoes" element={<Aprovacoes />} />

        <Route path="/diretores" element={<Diretores />} />

        <Route path="/frequencias" element={<Frequencias />} />

        <Route path="/ocorrencias" element={<Ocorrencias />} />

        <Route path="/professores" element={<Professores />} />

        <Route
          path="/professores-turmas"
          element={<ProfessoresTurmas />}
        />

        <Route path="/turmas" element={<Turmas />} />

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App