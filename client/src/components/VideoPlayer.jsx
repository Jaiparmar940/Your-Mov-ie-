import { useEffect, useRef } from 'react';

export default function VideoPlayer({ socket, onTimeUpdate, state }) {
  const videoRef = useRef(null);
  const timeUpdateIntervalRef = useRef(null);

  // Get video URL based on current hostname
  const getVideoURL = () => {
    const hostname = window.location.hostname;
    const port = 3001;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return `http://localhost:${port}/video.mp4`;
    }
    return `http://${hostname}:${port}/video.mp4`;
  };

  // Function to start video playback
  const startVideoPlayback = async (video) => {
    try {
      console.log('startVideoPlayback called, video readyState:', video.readyState);
      video.currentTime = 0;
      
      // Wait for video to be ready if needed
      if (video.readyState < 2) {
        console.log('Waiting for video to load...');
        await new Promise((resolve) => {
          const onCanPlay = () => {
            video.removeEventListener('canplay', onCanPlay);
            resolve();
          };
          video.addEventListener('canplay', onCanPlay);
          // Timeout after 5 seconds
          setTimeout(() => {
            video.removeEventListener('canplay', onCanPlay);
            resolve();
          }, 5000);
        });
      }
      
      const playPromise = video.play();
      if (playPromise !== undefined) {
        await playPromise;
        console.log('Video started playing');
      }
    } catch (error) {
      console.error('Error starting video:', error);
      // Try again after a short delay
      setTimeout(() => {
        video.play().catch(err => console.error('Retry play failed:', err));
      }, 500);
    }
  };

  useEffect(() => {
    if (!socket || !videoRef.current) return;

    const video = videoRef.current;

    const handleStartVideo = () => {
      startVideoPlayback(video);
    };

    const handleVotingPointReached = () => {
      video.pause();
    };

    const handleResumeVideo = (data) => {
      video.currentTime = data.time;
      video.play();
    };

    const handleVideoEnded = () => {
      video.pause();
    };

    const handleResetVideo = () => {
      video.pause();
      video.currentTime = 0;
    };

    // Handle video naturally ending (HTML5 ended event)
    const handleVideoNaturalEnd = () => {
      console.log('Video ended naturally');
      // Notify server that video ended naturally
      if (socket) {
        socket.emit('video-ended-naturally');
      }
    };

    socket.on('start-video', handleStartVideo);
    socket.on('voting-point-reached', handleVotingPointReached);
    socket.on('resume-video', handleResumeVideo);
    socket.on('video-ended', handleVideoEnded);
    socket.on('reset-video', handleResetVideo);

    // Listen for HTML5 video ended event
    video.addEventListener('ended', handleVideoNaturalEnd);

    // Send time updates to server periodically
    // Only send updates when video is actually playing (not paused)
    timeUpdateIntervalRef.current = setInterval(() => {
      if (video && !video.paused && video.readyState >= 2) {
        onTimeUpdate(video.currentTime);
      }
    }, 500); // Update every 500ms

    return () => {
      socket.off('start-video', handleStartVideo);
      socket.off('voting-point-reached', handleVotingPointReached);
      socket.off('resume-video', handleResumeVideo);
      socket.off('video-ended', handleVideoEnded);
      socket.off('reset-video', handleResetVideo);
      video.removeEventListener('ended', handleVideoNaturalEnd);
      if (timeUpdateIntervalRef.current) {
        clearInterval(timeUpdateIntervalRef.current);
      }
    };
  }, [socket, onTimeUpdate]);

  // Auto-play if state is already 'playing' when component mounts or state changes to playing
  useEffect(() => {
    if (videoRef.current && state && state.videoState === 'playing' && videoRef.current.paused) {
      console.log('State is playing but video is paused, starting playback...');
      const video = videoRef.current;
      startVideoPlayback(video).catch(err => console.error('Auto-play failed:', err));
    }
  }, [state]);

  return (
    <video
      ref={videoRef}
      src={getVideoURL()}
      controls
      crossOrigin="anonymous"
      preload="auto"
      onError={(e) => {
        console.error('Video error:', e);
        console.error('Video element error:', e.target.error);
        console.error('Video src:', getVideoURL());
      }}
      onLoadStart={() => console.log('Video loading started')}
      onLoadedData={() => {
        console.log('Video loaded');
        console.log('Video duration:', videoRef.current?.duration);
      }}
      onCanPlay={() => console.log('Video can play')}
      onPlay={() => console.log('Video playing')}
      onPause={() => console.log('Video paused')}
      style={{
        width: '100%',
        height: 'auto',
        maxHeight: '90vh',
        backgroundColor: '#000'
      }}
    />
  );
}

