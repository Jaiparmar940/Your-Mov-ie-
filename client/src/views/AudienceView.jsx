import { useSocket } from '../hooks/useSocket';
import VotingInterface from '../components/VotingInterface';

export default function AudienceView() {
  const { socket, connected, state } = useSocket();

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      padding: '2rem',
      backgroundColor: '#1a1a1a'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '2rem'
      }}>
        <h1 style={{ color: '#FF9800' }}>Audience View</h1>
        <div style={{
          padding: '0.5rem 1rem',
          borderRadius: '20px',
          backgroundColor: connected ? '#4CAF50' : '#f44336',
          color: '#fff',
          fontSize: '0.9rem'
        }}>
          {connected ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      {state && state.videoState === 'voting' && (
        <div style={{
          marginBottom: '2rem',
          padding: '1.5rem',
          backgroundColor: '#FF9800',
          borderRadius: '12px',
          textAlign: 'center',
          boxShadow: '0 4px 16px rgba(255, 152, 0, 0.3)',
          animation: 'pulse 2s infinite'
        }}>
          <div style={{ 
            fontSize: '1.5rem', 
            fontWeight: 'bold',
            color: '#000',
            marginBottom: '0.5rem'
          }}>
            🗳️ Voting is Now Active!
          </div>
          <div style={{ 
            fontSize: '1rem',
            color: '#000',
            opacity: 0.9
          }}>
            Make your choice below
          </div>
        </div>
      )}

      {state && state.videoState === 'ended' && (() => {
        // Get image URL based on current hostname (same pattern as video)
        const hostname = window.location.hostname;
        const port = 3001;
        const imageURL = (hostname === 'localhost' || hostname === '127.0.0.1')
          ? `http://localhost:${port}/time.png`
          : `http://${hostname}:${port}/time.png`;
        
        return (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem 0.5rem',
            textAlign: 'center',
            flex: 1
          }}>
            <div style={{
              padding: '1.5rem 1rem',
              backgroundColor: '#2a2a2a',
              borderRadius: '16px',
              border: '2px solid #4CAF50',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
              maxWidth: '800px',
              width: '100%'
            }}>
              <div style={{
                fontSize: '3rem',
                marginBottom: '1.5rem'
              }}>
                🎬
              </div>
              
              <h2 style={{
                color: '#4CAF50',
                fontSize: '2.5rem',
                marginBottom: '1.5rem',
                fontWeight: 'bold'
              }}>
                This concludes our preview
              </h2>
              
              <p style={{
                color: '#ccc',
                fontSize: '1.3rem',
                lineHeight: '1.6',
                marginBottom: '2.5rem'
              }}>
                We want audiences to feel a quick jolt of curiosity, the sense that time isn't behaving the way it should, and that they're being invited into the middle of whatever caused the break.
              </p>

              <div style={{
                marginTop: '2rem',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center'
              }}>
                <img
                  src={imageURL}
                  alt="Time"
                  style={{
                    maxWidth: '100%',
                    height: 'auto',
                    borderRadius: '12px',
                    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)'
                  }}
                  onError={(e) => {
                    console.error('Error loading image:', imageURL);
                    e.target.style.display = 'none';
                  }}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {state && state.videoState !== 'ended' && (
        <VotingInterface socket={socket} state={state} />
      )}
    </div>
  );
}

