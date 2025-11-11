# Interactive Film Voting Webapp

A React webapp that allows an audience to connect and vote on what happens next during a film. The video plays on a media view once a presenter presses start, stops at a voting point, allows audience voting for 30 seconds, then resumes based on the winning choice.

## Architecture

- **Backend**: Node.js/Express server with Socket.io for real-time WebSocket communication
- **Frontend**: React app with three distinct views (Presenter, Media, Audience)
- **Communication**: WebSocket events for state synchronization
- **Video**: Local video file served from backend, played in Media view

## Setup

1. Install dependencies:
```bash
npm install
cd client && npm install
```

2. Add a video file:
   - Place a video file named `video.mp4` in the `server/` directory
   - The video will be served at `http://localhost:3001/video.mp4`

3. Start the development servers:
```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:3001`
- Frontend dev server on `http://localhost:3000`

## Usage

1. Open three browser windows/tabs:
   - **Presenter View**: `http://localhost:3000/presenter`
   - **Media View**: `http://localhost:3000/media`
   - **Audience View**: `http://localhost:3000/audience` (can open multiple instances)

2. On the Presenter View, click "Start Video" to begin playback

3. The video will play on the Media View and automatically pause at the voting point (30 seconds by default)

4. Audience members can vote on one of two options during the 1-minute voting period

5. After voting ends, the video automatically resumes at the timestamp corresponding to the winning option

## Configuration

Edit `server/index.js` to customize:
- `votingPointTimestamp`: When the video stops for voting (default: 30 seconds)
- `votingDuration`: How long voting lasts (default: 30 seconds)
- `resumeTimestamps`: Where to resume based on each option (default: option1 at 60s, option2 at 90s)

## Views

- **Presenter View** (`/presenter`): Control panel to start the video and monitor status
- **Media View** (`/media`): Displays the video player
- **Audience View** (`/audience`): Voting interface for audience members

