import { useSocket } from '../hooks/useSocket';

const OPTION_LABELS = {
  option1: 'Dr. Solis reports her mistake and calls for help.',
  option2: 'Dr. Solis runs away without telling anyone'
};

export default function PresenterView() {
  const { socket, connected, state } = useSocket();

  const handleStart = () => {
    if (socket) {
      // Allow starting if state is idle, ended, or not yet received (assume idle)
      const canStart = !state || state.videoState === 'idle' || state.videoState === 'ended';
      if (canStart) {
        socket.emit('start-video');
      }
    }
  };

  const canStartVideo = connected && socket && (!state || state.videoState === 'idle' || state.videoState === 'ended');

  const handleReset = () => {
    if (socket && state && state.videoState !== 'idle') {
      socket.emit('reset-video');
    }
  };

  const handleEndVoting = () => {
    if (socket && state && state.videoState === 'voting') {
      socket.emit('end-voting');
    }
  };

  const getStateDisplay = () => {
    if (!state) return 'Loading...';
    switch (state.videoState) {
      case 'idle':
        return 'Ready to start';
      case 'playing':
        return 'Video playing';
      case 'voting':
        return 'Voting in progress';
      case 'paused':
        return 'Paused';
      case 'ended':
        return 'Video ended';
      default:
        return 'Unknown state';
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      backgroundColor: '#1a1a1a'
    }}>
      <h1 style={{ marginBottom: '2rem', color: '#4CAF50' }}>Presenter View</h1>
      
      <div style={{
        padding: '2rem',
        backgroundColor: '#2a2a2a',
        borderRadius: '12px',
        minWidth: '400px',
        textAlign: 'center'
      }}>
        <div style={{ marginBottom: '2rem' }}>
          <div style={{
            display: 'inline-block',
            padding: '0.5rem 1rem',
            borderRadius: '20px',
            backgroundColor: connected ? '#4CAF50' : '#f44336',
            color: '#fff',
            fontSize: '0.9rem',
            marginBottom: '1rem'
          }}>
            {connected ? 'Connected' : 'Disconnected'}
          </div>
        </div>

        <div style={{
          marginBottom: '2rem',
          padding: '1rem',
          backgroundColor: '#333',
          borderRadius: '8px',
          fontSize: '1.2rem'
        }}>
          Status: {getStateDisplay()}
        </div>

        {state && state.videoState === 'ended' && (() => {
          // Get image URL based on current hostname (same pattern as video)
          const hostname = window.location.hostname;
          const port = 3001;
          const imageURL = (hostname === 'localhost' || hostname === '127.0.0.1')
            ? `http://localhost:${port}/time.png`
            : `http://${hostname}:${port}/time.png`;
          
          return (
            <div style={{
              marginBottom: '2rem',
              padding: '1.5rem',
              backgroundColor: '#2a2a2a',
              borderRadius: '12px',
              border: '2px solid #4CAF50',
              textAlign: 'center'
            }}>
              <img
                src={imageURL}
                alt="Time"
                style={{
                  maxWidth: '100%',
                  height: 'auto',
                  maxHeight: '400px',
                  borderRadius: '8px',
                  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.5)'
                }}
                onError={(e) => {
                  console.error('Error loading image:', imageURL);
                  e.target.style.display = 'none';
                }}
              />
            </div>
          );
        })()}

        {/* Debug info - remove in production */}
        {process.env.NODE_ENV === 'development' && (
          <div style={{
            marginBottom: '1rem',
            padding: '0.5rem',
            backgroundColor: '#444',
            borderRadius: '4px',
            fontSize: '0.8rem',
            color: '#aaa',
            fontFamily: 'monospace'
          }}>
            Debug: connected={String(connected)}, state={state ? JSON.stringify(state.videoState) : 'null'}
          </div>
        )}

        {state && state.videoState === 'voting' && (
          <div style={{
            marginBottom: '2rem',
            padding: '1rem',
            backgroundColor: '#FF9800',
            borderRadius: '8px',
            color: '#000'
          }}>
            <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>Voting in progress</div>
            <div style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>
              <div style={{ marginBottom: '0.25rem' }}>
                <strong>Option 1:</strong> {OPTION_LABELS.option1}
              </div>
              <div>Votes: {state.votes?.option1 || 0}</div>
            </div>
            <div style={{ fontSize: '0.9rem', marginBottom: '1rem', marginTop: '0.5rem' }}>
              <div style={{ marginBottom: '0.25rem' }}>
                <strong>Option 2:</strong> {OPTION_LABELS.option2}
              </div>
              <div>Votes: {state.votes?.option2 || 0}</div>
            </div>
            <button
              onClick={handleEndVoting}
              disabled={!connected || !socket}
              style={{
                padding: '0.75rem 2rem',
                fontSize: '1rem',
                backgroundColor: (!connected || !socket) ? '#999' : '#4CAF50',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: (!connected || !socket) ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.3s',
                fontWeight: 'bold'
              }}
            >
              End Voting Now
            </button>
          </div>
        )}

        <div style={{
          display: 'flex',
          gap: '1rem',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          <button
            onClick={handleStart}
            disabled={!canStartVideo}
            style={{
              padding: '1rem 3rem',
              fontSize: '1.2rem',
              backgroundColor: !canStartVideo ? '#555' : '#4CAF50',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              cursor: !canStartVideo ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.3s'
            }}
          >
            {state?.videoState === 'ended' ? 'Restart Video' : 'Start Video'}
          </button>

          <button
            onClick={handleReset}
            disabled={!connected || !state || state.videoState === 'idle'}
            style={{
              padding: '1rem 3rem',
              fontSize: '1.2rem',
              backgroundColor: (!connected || !state || state.videoState === 'idle') ? '#555' : '#f44336',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              cursor: (!connected || !state || state.videoState === 'idle') ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.3s'
            }}
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}

