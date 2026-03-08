import '@/App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from '@/pages/Home';
import CreateLaudo from '@/pages/CreateLaudo';
import Templates from '@/pages/Templates';
import { Toaster } from '@/components/ui/sonner';

function App() {
  return (
    <div className='App'>
      <Toaster position='top-center' />
      <BrowserRouter>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/create' element={<CreateLaudo />} />
          <Route path='/edit/:id' element={<CreateLaudo />} />
          <Route path='/templates' element={<Templates />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;