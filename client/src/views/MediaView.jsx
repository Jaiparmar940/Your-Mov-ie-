import { useSocket } from '../hooks/useSocket';
import VideoPlayer from '../components/VideoPlayer';
import { QRCodeSVG } from 'qrcode.react';

export default function MediaView() {
  const { socket, connected, state, audienceURL } = useSocket();

  const handleTimeUpdate = (time) => {
    // Only send time updates if video should be playing (not idle or ended)
    if (socket && state && (state.videoState === 'playing' || state.videoState === 'voting')) {
      socket.emit('video-time-update', time);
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
      backgroundColor: '#000'
    }}>
      <div style={{
        position: 'absolute',
        top: '1rem',
        right: '1rem',
        padding: '0.5rem 1rem',
        borderRadius: '20px',
        backgroundColor: connected ? '#4CAF50' : '#f44336',
        color: '#fff',
        fontSize: '0.9rem'
      }}>
        {connected ? 'Connected' : 'Disconnected'}
      </div>

      <h1 style={{ 
        marginBottom: '2rem', 
        color: '#2196F3',
        textAlign: 'center'
      }}>
        Media View
      </h1>

      {state && state.videoState === 'voting' && (
        <div style={{
          marginBottom: '2rem',
          padding: '1rem 2rem',
          backgroundColor: '#FF9800',
          borderRadius: '8px',
          color: '#000',
          fontSize: '1.2rem',
          fontWeight: 'bold'
        }}>
          Voting in progress - Video paused
        </div>
      )}

      <div style={{
        width: '100%',
        maxWidth: '1200px',
        display: 'flex',
        justifyContent: 'center',
        position: 'relative'
      }}>
        {state && state.videoState === 'idle' ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '3rem',
            backgroundColor: '#1a1a1a',
            borderRadius: '16px',
            border: '2px solid #444',
            minWidth: '400px',
            minHeight: '400px'
          }}>
            <div style={{
              padding: '1rem 2rem',
              backgroundColor: '#FF9800',
              borderRadius: '8px',
              marginBottom: '2rem',
              textAlign: 'center',
              border: '2px solid #FF6F00',
              boxShadow: '0 4px 12px rgba(255, 152, 0, 0.4)'
            }}>
              <div style={{
                color: '#000',
                fontSize: '1.3rem',
                fontWeight: 'bold',
                marginBottom: '0.5rem'
              }}>
                ⚠️ Important
              </div>
              <div style={{
                color: '#000',
                fontSize: '1.1rem',
                fontWeight: '600'
              }}>
                You must be connected to the Dukeblue network
              </div>
            </div>
            <h2 style={{
              color: '#2196F3',
              fontSize: '1.8rem',
              marginBottom: '2rem',
              textAlign: 'center'
            }}>
              Scan to Join
            </h2>
            {audienceURL ? (
              <>
                <div style={{
                  padding: '1.5rem',
                  backgroundColor: '#fff',
                  borderRadius: '12px',
                  marginBottom: '1.5rem'
                }}>
                  <QRCodeSVG
                    value={audienceURL}
                    size={300}
                    level="H"
                    includeMargin={true}
                  />
                </div>
                <div style={{
                  textAlign: 'center',
                  color: '#ccc',
                  fontSize: '1rem',
                  marginTop: '1rem',
                  wordBreak: 'break-all',
                  maxWidth: '350px'
                }}>
                  {audienceURL}
                </div>
              </>
            ) : (
              <div style={{
                padding: '2rem',
                backgroundColor: '#333',
                borderRadius: '12px',
                marginBottom: '1.5rem',
                textAlign: 'center',
                color: '#888'
              }}>
                <div style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
                  Loading QR code...
                </div>
                <div style={{ fontSize: '0.9rem' }}>
                  Waiting for server connection
                </div>
              </div>
            )}
            <div style={{
              textAlign: 'center',
              color: '#888',
              fontSize: '0.9rem',
              marginTop: '1rem',
              fontStyle: 'italic'
            }}>
              Scan with your phone to access the audience view
            </div>
          </div>
        ) : state && state.videoState === 'ended' ? (() => {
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
              padding: '2rem',
              backgroundColor: '#1a1a1a',
              borderRadius: '16px',
              border: '2px solid #444',
              width: '100%',
              maxWidth: '1200px'
            }}>
              <img
                src={imageURL}
                alt="Time"
                style={{
                  maxWidth: '40%',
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
          );
        })() : (
          <VideoPlayer socket={socket} onTimeUpdate={handleTimeUpdate} state={state} />
        )}
      </div>

      {state && (
        <div style={{
          marginTop: '2rem',
          padding: '1rem',
          backgroundColor: '#2a2a2a',
          borderRadius: '8px',
          fontSize: '0.9rem',
          color: '#888'
        }}>
          Current Time: {state.currentTime?.toFixed(1)}s | State: {state.videoState}
          {process.env.NODE_ENV === 'development' && (
            <div style={{ marginTop: '0.5rem', fontSize: '0.8rem' }}>
              Debug: audienceURL={audienceURL ? 'received' : 'not received'}
            </div>
          )}
        </div>
      )}

    </div>
  );
}

