import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get local IP address
function getLocalIPAddress() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal (loopback) and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost'; // Fallback to localhost if no network interface found
}

// Get local IP for CORS configuration
const getLocalIPForCORS = () => {
  const localIP = getLocalIPAddress();
  return localIP !== 'localhost' ? [`http://${localIP}:3000`, 'http://localhost:3000'] : ['http://localhost:3000'];
};

const app = express();
const httpServer = createServer(app);
const corsOrigins = getLocalIPForCORS();

const io = new Server(httpServer, {
  cors: {
    origin: corsOrigins,
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

app.use(cors({
  origin: corsOrigins,
  credentials: true
}));

// Serve video file with proper CORS headers
app.get('/video.mp4', (req, res) => {
  const origin = req.headers.origin;
  if (corsOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.sendFile(path.join(__dirname, 'video.mp4'));
});

// Serve time.png image with proper CORS headers
app.get('/time.png', (req, res) => {
  const origin = req.headers.origin;
  if (corsOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.sendFile(path.join(__dirname, 'time.png'));
});

// Serve other static files
app.use(express.static(path.join(__dirname)));

// Port constants
const PORT = 3001;
const CLIENT_PORT = 3000;

// Server state
const state = {
  videoState: 'idle', // 'idle' | 'playing' | 'voting' | 'paused' | 'ended'
  currentTime: 0,
  votes: {
    option1: 0,
    option2: 0
  },
  votingEndTime: null,
  votingTimeoutId: null, // Store timeout ID to cancel if voting ends early
  votingPointTimestamp: 30, // Video stops at 30 seconds
  votingDuration: 30, // 30 seconds voting period
  resumeTimestamps: {
    option1: 32, // Resume at 32 seconds if option1 wins
    option2: 39  // Resume at 39 seconds if option2 wins
  },
  lastWinner: null, // Track which option won to handle different stop points
  option1StopTimestamp: 38 // Stop at 38 seconds if option1 wins
};


// Broadcast state to all clients
function broadcastState() {
  try {
    // Create a clean, plain object copy of state (exclude votingTimeoutId as it's server-only)
    const stateToSend = {
      videoState: state.videoState,
      currentTime: Number(state.currentTime) || 0,
      votes: {
        option1: Number(state.votes.option1) || 0,
        option2: Number(state.votes.option2) || 0
      },
      votingEndTime: state.votingEndTime ? Number(state.votingEndTime) : null,
      votingPointTimestamp: Number(state.votingPointTimestamp) || 30,
      votingDuration: Number(state.votingDuration) || 30,
      resumeTimestamps: {
        option1: Number(state.resumeTimestamps.option1) || 32,
        option2: Number(state.resumeTimestamps.option2) || 39
      },
      lastWinner: state.lastWinner || null,
      option1StopTimestamp: Number(state.option1StopTimestamp) || 38
    };
    io.emit('state-sync', stateToSend);
  } catch (error) {
    console.error('Error broadcasting state:', error);
    console.error('Error stack:', error.stack);
  }
}

// Broadcast audience URL to all connected clients
function broadcastAudienceURL() {
  const localIP = getLocalIPAddress();
  const audienceURL = `http://${localIP}:${CLIENT_PORT}/audience`;
  io.emit('audience-url', { url: audienceURL, ip: localIP });
  return { url: audienceURL, ip: localIP };
}

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // If state is 'playing' but currentTime is 0, it's likely a stale state - reset to idle
  if (state.videoState === 'playing' && state.currentTime === 0 && !state.lastWinner) {
    console.warn('Detected stale playing state (time=0), resetting to idle');
    state.videoState = 'idle';
    state.currentTime = 0;
    state.votes = { option1: 0, option2: 0 };
    state.votingEndTime = null;
    state.lastWinner = null;
  }
  
  // Ensure state is valid - if somehow corrupted, reset to idle
  if (state.videoState !== 'idle' && state.videoState !== 'playing' && 
      state.videoState !== 'voting' && state.videoState !== 'paused' && 
      state.videoState !== 'ended') {
    console.warn('Invalid state detected, resetting to idle:', state.videoState);
    state.videoState = 'idle';
    state.currentTime = 0;
    state.votes = { option1: 0, option2: 0 };
    state.votingEndTime = null;
    state.lastWinner = null;
  }
  
  // Log state without votingTimeoutId (can't be serialized)
  const stateForLog = {
    videoState: state.videoState,
    currentTime: state.currentTime,
    votes: { ...state.votes },
    votingEndTime: state.votingEndTime,
    votingPointTimestamp: state.votingPointTimestamp,
    votingDuration: state.votingDuration,
    resumeTimestamps: { ...state.resumeTimestamps },
    lastWinner: state.lastWinner,
    option1StopTimestamp: state.option1StopTimestamp
    // Explicitly exclude votingTimeoutId
  };
  console.log('Current server state:', JSON.stringify(stateForLog, null, 2));
  
  // Send current state to newly connected client
  try {
    const stateToSend = {
      videoState: state.videoState,
      currentTime: Number(state.currentTime) || 0,
      votes: {
        option1: Number(state.votes.option1) || 0,
        option2: Number(state.votes.option2) || 0
      },
      votingEndTime: state.votingEndTime ? Number(state.votingEndTime) : null,
      votingPointTimestamp: Number(state.votingPointTimestamp) || 30,
      votingDuration: Number(state.votingDuration) || 30,
      resumeTimestamps: {
        option1: Number(state.resumeTimestamps.option1) || 32,
        option2: Number(state.resumeTimestamps.option2) || 39
      },
      lastWinner: state.lastWinner || null,
      option1StopTimestamp: Number(state.option1StopTimestamp) || 38
    };
    socket.emit('state-sync', stateToSend);
  } catch (error) {
    console.error('Error sending initial state:', error);
    console.error('Error stack:', error.stack);
  }
  
  // Send local IP address and audience URL
  const localIP = getLocalIPAddress();
  const audienceURL = `http://${localIP}:${CLIENT_PORT}/audience`;
  const socketServerURL = `http://${localIP}:${PORT}`;
  console.log('Sending audience URL to client:', audienceURL);
  socket.emit('audience-url', { 
    url: audienceURL, 
    ip: localIP,
    socketServerURL: socketServerURL 
  });

  // Presenter starts video
  socket.on('start-video', () => {
    if (state.videoState === 'idle' || state.videoState === 'ended') {
      state.videoState = 'playing';
      state.currentTime = 0;
      state.votes = { option1: 0, option2: 0 };
      state.votingEndTime = null;
      state.lastWinner = null; // Reset winner when starting new playback
      io.emit('start-video');
      broadcastState();
      console.log('Video started');
    }
  });

  // Presenter resets video
  socket.on('reset-video', () => {
    console.log('Reset video requested. Current state:', state.videoState);
    // Cancel voting timeout if it exists
    if (state.votingTimeoutId) {
      clearTimeout(state.votingTimeoutId);
      state.votingTimeoutId = null;
    }
    state.videoState = 'idle';
    state.currentTime = 0;
    state.votes = { option1: 0, option2: 0 };
    state.votingEndTime = null;
    state.lastWinner = null;
    io.emit('reset-video');
    broadcastState();
    // Log state without votingTimeoutId
    const stateForLog = {
      videoState: state.videoState,
      currentTime: state.currentTime,
      votes: { ...state.votes },
      votingEndTime: state.votingEndTime,
      votingPointTimestamp: state.votingPointTimestamp,
      votingDuration: state.votingDuration,
      resumeTimestamps: { ...state.resumeTimestamps },
      lastWinner: state.lastWinner,
      option1StopTimestamp: state.option1StopTimestamp
    };
    console.log('Video reset to idle. New state:', JSON.stringify(stateForLog, null, 2));
  });

  // Presenter ends voting early
  socket.on('end-voting', () => {
    if (state.videoState === 'voting') {
      // Cancel the automatic voting timeout if it exists
      if (state.votingTimeoutId) {
        clearTimeout(state.votingTimeoutId);
        state.votingTimeoutId = null;
      }
      
      console.log('Ending voting early. Current votes:', state.votes);
      const winner = state.votes.option1 >= state.votes.option2 ? 'option1' : 'option2';
      state.lastWinner = winner;
      const resumeTime = state.resumeTimestamps[winner];
      state.videoState = 'playing';
      state.currentTime = resumeTime;
      state.votingEndTime = null;
      io.emit('resume-video', { time: resumeTime, winner });
      broadcastState();
      console.log('Voting ended early. Winner:', winner, 'Resuming at', resumeTime, 'seconds');
    }
  });

  // Media view sends time updates
  socket.on('video-time-update', (time) => {
    // Only update time if video is actually playing (not idle or ended)
    if (state.videoState === 'idle' || state.videoState === 'ended') {
      return; // Ignore time updates when video should be stopped
    }
    state.currentTime = time;
    
    // Check if voting point is reached (first voting point at 30 seconds)
    if (state.videoState === 'playing' && time >= state.votingPointTimestamp && !state.lastWinner) {
      state.videoState = 'voting';
      state.votingEndTime = Date.now() + (state.votingDuration * 1000);
      state.votes = { option1: 0, option2: 0 };
      io.emit('voting-point-reached');
      broadcastState();
      console.log('Voting point reached at', time, 'seconds');
      
      // Set timer to end voting after 30 seconds
      state.votingTimeoutId = setTimeout(() => {
        if (state.videoState === 'voting') {
          const winner = state.votes.option1 >= state.votes.option2 ? 'option1' : 'option2';
          state.lastWinner = winner;
          const resumeTime = state.resumeTimestamps[winner];
          state.videoState = 'playing';
          state.currentTime = resumeTime;
          state.votingEndTime = null;
          state.votingTimeoutId = null;
          io.emit('resume-video', { time: resumeTime, winner });
          broadcastState();
          console.log('Voting complete. Winner:', winner, 'Resuming at', resumeTime, 'seconds');
        }
      }, state.votingDuration * 1000);
    }
    
    // If option1 won, stop at 38 seconds
    if (state.videoState === 'playing' && state.lastWinner === 'option1' && time >= state.option1StopTimestamp) {
      state.videoState = 'ended';
      io.emit('video-ended');
      broadcastState();
      console.log('Video stopped at 38 seconds (option1 path)');
    }
    
    // If option2 won, detect when video ends naturally (around 48 seconds)
    // Check if we're near the end of the video (within 0.5 seconds of 48 seconds)
    if (state.videoState === 'playing' && state.lastWinner === 'option2' && time >= 47.5) {
      state.videoState = 'ended';
      io.emit('video-ended');
      broadcastState();
      console.log('Video ended naturally at', time, 'seconds (option2 path)');
    }
  });

  // Handle video ended naturally (from client-side ended event)
  socket.on('video-ended-naturally', () => {
    if (state.videoState === 'playing' && state.lastWinner === 'option2') {
      state.videoState = 'ended';
      io.emit('video-ended');
      broadcastState();
      console.log('Video ended naturally (option2 path)');
    }
  });

  // Audience submits vote
  socket.on('vote', (option) => {
    try {
      if (state.videoState === 'voting' && (option === 'option1' || option === 'option2')) {
        state.votes[option]++;
        console.log('Vote received:', option, 'Total:', state.votes[option]);
        // Broadcast state before any other operations
        broadcastState();
      } else {
        console.log('Vote rejected - state:', state.videoState, 'option:', option);
      }
    } catch (error) {
      console.error('Error processing vote:', error);
      console.error('Error stack:', error.stack);
      // Don't crash the server, just log the error
    }
  });

  // Client requests audience URL
  socket.on('request-audience-url', () => {
    const localIP = getLocalIPAddress();
    const audienceURL = `http://${localIP}:${CLIENT_PORT}/audience`;
    const socketServerURL = `http://${localIP}:${PORT}`;
    console.log('Client requested audience URL, sending:', audienceURL);
    socket.emit('audience-url', { 
      url: audienceURL, 
      ip: localIP,
      socketServerURL: socketServerURL 
    });
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  // Ensure state is reset to idle on server start
  state.videoState = 'idle';
  state.currentTime = 0;
  state.votes = { option1: 0, option2: 0 };
  state.votingEndTime = null;
  state.lastWinner = null;
  
  const { url: audienceURL, ip: localIP } = broadcastAudienceURL();
  
  console.log(`Server running on http://localhost:${PORT} and http://${localIP}:${PORT}`);
  console.log(`Video file should be placed at: ${path.join(__dirname, 'video.mp4')}`);
  console.log(`Local IP: ${localIP}`);
  console.log(`Audience URL: ${audienceURL}`);
  console.log(`Socket server URL: http://${localIP}:${PORT}`);
  // Log initial state without votingTimeoutId
  const stateForLog = {
    videoState: state.videoState,
    currentTime: state.currentTime,
    votes: { ...state.votes },
    votingEndTime: state.votingEndTime,
    votingPointTimestamp: state.votingPointTimestamp,
    votingDuration: state.votingDuration,
    resumeTimestamps: { ...state.resumeTimestamps },
    lastWinner: state.lastWinner,
    option1StopTimestamp: state.option1StopTimestamp
  };
  console.log(`Initial state: ${JSON.stringify(stateForLog, null, 2)}`);
});

