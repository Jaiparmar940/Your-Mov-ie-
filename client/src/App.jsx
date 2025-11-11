import { BrowserRouter, Routes, Route } from 'react-router-dom';
import PresenterView from './views/PresenterView';
import MediaView from './views/MediaView';
import AudienceView from './views/AudienceView';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/presenter" element={<PresenterView />} />
        <Route path="/media" element={<MediaView />} />
        <Route path="/audience" element={<AudienceView />} />
        <Route path="/" element={
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h1>Interactive Film Voting</h1>
            <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
              <a href="/presenter" style={{ color: '#4CAF50', textDecoration: 'none', fontSize: '1.2rem' }}>Presenter View</a>
              <a href="/media" style={{ color: '#2196F3', textDecoration: 'none', fontSize: '1.2rem' }}>Media View</a>
              <a href="/audience" style={{ color: '#FF9800', textDecoration: 'none', fontSize: '1.2rem' }}>Audience View</a>
            </div>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

