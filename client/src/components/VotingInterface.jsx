import { useState, useEffect } from 'react';

const OPTION_LABELS = {
  option1: 'Dr. Solis reports her mistake and calls for help.',
  option2: 'Dr. Solis runs away without telling anyone'
};

export default function VotingInterface({ socket, state }) {
  const [selectedOption, setSelectedOption] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);

  useEffect(() => {
    if (!state || state.videoState !== 'voting') {
      setSelectedOption(null);
      return;
    }

    // Calculate time remaining
    const updateTimer = () => {
      if (state.votingEndTime) {
        const remaining = Math.max(0, Math.ceil((state.votingEndTime - Date.now()) / 1000));
        setTimeRemaining(remaining);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [state]);

  const handleVote = (option) => {
    if (state && state.videoState === 'voting' && !selectedOption) {
      setSelectedOption(option);
      socket.emit('vote', option);
    }
  };

  if (!state || state.videoState !== 'voting') {
    const getWaitingMessage = () => {
      if (!state) return 'Connecting...';
      switch (state.videoState) {
        case 'idle':
          return 'Waiting for the video to start';
        case 'playing':
          return 'Video is playing...';
        case 'ended':
          return 'Video has ended';
        default:
          return 'Waiting for voting to begin...';
      }
    };

    const getInstructions = () => {
      if (!state || state.videoState === 'idle') {
        return 'The presenter will start the video soon. When it reaches a decision point, you\'ll be able to vote on what happens next!';
      } else if (state.videoState === 'playing') {
        return 'The video is currently playing. When it reaches a decision point, voting will begin automatically.';
      } else if (state.videoState === 'ended') {
        return 'The interactive experience has ended. Thank you for participating!';
      }
      return 'Get ready to vote on what happens next in the story!';
    };

    return (
      <div style={{ 
        padding: '3rem 1rem', 
        textAlign: 'center',
        maxWidth: '900px',
        margin: '0 auto'
      }}>
        <div style={{
          padding: '2.5rem 1.5rem',
          backgroundColor: '#2a2a2a',
          borderRadius: '16px',
          border: '2px solid #444',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
        }}>
          <div style={{
            fontSize: '3rem',
            marginBottom: '1.5rem',
            opacity: 0.7
          }}>
            🎬
          </div>
          
          <h2 style={{
            color: '#FF9800',
            fontSize: '2rem',
            marginBottom: '1rem',
            fontWeight: 'bold'
          }}>
            {getWaitingMessage()}
          </h2>
          
          <p style={{
            color: '#ccc',
            fontSize: '1.1rem',
            lineHeight: '1.6',
            maxWidth: '600px',
            margin: '0 auto 2rem'
          }}>
            {getInstructions()}
          </p>

          {state && state.videoState === 'idle' && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1.5rem',
              marginTop: '2rem',
              padding: '1.5rem',
              backgroundColor: '#333',
              borderRadius: '12px',
              textAlign: 'left'
            }}>
              <div style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                How it works:
              </div>
              <div style={{ color: '#bbb', fontSize: '1rem', lineHeight: '1.8' }}>
                <div style={{ marginBottom: '0.75rem' }}>
                  <span style={{ color: '#4CAF50', marginRight: '0.5rem' }}>✓</span>
                  The presenter will start the video
                </div>
                <div style={{ marginBottom: '0.75rem' }}>
                  <span style={{ color: '#4CAF50', marginRight: '0.5rem' }}>✓</span>
                  At a key moment, the video will pause
                </div>
                <div style={{ marginBottom: '0.75rem' }}>
                  <span style={{ color: '#4CAF50', marginRight: '0.5rem' }}>✓</span>
                  You'll have 30 seconds to vote on what happens next
                </div>
                <div>
                  <span style={{ color: '#4CAF50', marginRight: '0.5rem' }}>✓</span>
                  The video will continue based on the winning choice
                </div>
              </div>
            </div>
          )}

          {state && state.videoState === 'playing' && (
            <div style={{
              marginTop: '2rem',
              padding: '1.5rem',
              backgroundColor: '#1a4d2e',
              borderRadius: '12px',
              border: '1px solid #2d7a4d'
            }}>
              <div style={{ color: '#4CAF50', fontSize: '1rem', fontWeight: 'bold' }}>
                ⏱️ Video is playing... Decision point coming soon!
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ 
        textAlign: 'center', 
        marginBottom: '2rem',
        fontSize: '1.5rem',
        fontWeight: 'bold'
      }}>
        Time Remaining: {timeRemaining}s
      </div>

      <div style={{
        display: 'flex',
        gap: '2rem',
        justifyContent: 'center',
        flexWrap: 'wrap'
      }}>
        <button
          onClick={() => handleVote('option1')}
          disabled={selectedOption !== null}
          style={{
            padding: '2rem 4rem',
            fontSize: '1.2rem',
            backgroundColor: selectedOption === 'option1' ? '#4CAF50' : selectedOption ? '#333' : '#2196F3',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: selectedOption === null ? 'pointer' : 'not-allowed',
            opacity: selectedOption && selectedOption !== 'option1' ? 0.5 : 1,
            transition: 'all 0.3s',
            minWidth: '300px',
            maxWidth: '400px'
          }}
        >
          {OPTION_LABELS.option1}
          <div style={{ marginTop: '1rem', fontSize: '1rem' }}>
            Votes: {state.votes?.option1 || 0}
          </div>
        </button>

        <button
          onClick={() => handleVote('option2')}
          disabled={selectedOption !== null}
          style={{
            padding: '2rem 4rem',
            fontSize: '1.2rem',
            backgroundColor: selectedOption === 'option2' ? '#4CAF50' : selectedOption ? '#333' : '#FF9800',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: selectedOption === null ? 'pointer' : 'not-allowed',
            opacity: selectedOption && selectedOption !== 'option2' ? 0.5 : 1,
            transition: 'all 0.3s',
            minWidth: '300px',
            maxWidth: '400px'
          }}
        >
          {OPTION_LABELS.option2}
          <div style={{ marginTop: '1rem', fontSize: '1rem' }}>
            Votes: {state.votes?.option2 || 0}
          </div>
        </button>
      </div>

      {selectedOption && (
        <div style={{
          textAlign: 'center',
          marginTop: '2rem',
          padding: '1rem',
          backgroundColor: '#4CAF50',
          borderRadius: '8px',
          fontSize: '1.2rem'
        }}>
          You voted for: {OPTION_LABELS[selectedOption]}
        </div>
      )}
    </div>
  );
}

