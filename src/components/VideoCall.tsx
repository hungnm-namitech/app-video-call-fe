import { useEffect, useRef, useState, useCallback } from 'react'
import type { ChimeSession } from '../hooks/useChimeSession'
import namitechLogo from '../assets/namitech.svg'

type PipTile = 'local' | 'remote' | null

interface TileProps {
  tileId: number | null
  label: string
  isLocal?: boolean
  isPip?: boolean
  onTogglePip: () => void
  bindVideoElement: ChimeSession['bindVideoElement']
}

function VideoTile({ tileId, label, isLocal, isPip, onTogglePip, bindVideoElement }: TileProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (tileId !== null) {
      bindVideoElement(tileId, videoRef.current)
    }
  }, [tileId, bindVideoElement])

  const tileClass = ['video-tile', isLocal ? 'local' : 'remote', isPip ? 'pip' : ''].filter(Boolean).join(' ')

  return (
    <div className={tileClass}>
      {tileId !== null ? (
        <video ref={videoRef} autoPlay playsInline muted={!!isLocal} />
      ) : (
        <div className="video-placeholder">
          <span>{isLocal ? '📷 Camera off' : '⏳ Waiting for peer…'}</span>
        </div>
      )}
      <span className="video-label">{label}</span>
      <button
        className="pip-btn"
        onClick={onTogglePip}
        title={isPip ? 'Restore' : 'Minimize to corner'}
      >
        {isPip ? (
          // Restore / expand icon
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <polyline points="9,1 13,1 13,5" />
            <polyline points="5,13 1,13 1,9" />
            <line x1="13" y1="1" x2="8" y2="6" />
            <line x1="1" y1="13" x2="6" y2="8" />
          </svg>
        ) : (
          // Minimize / PIP icon
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <polyline points="1,5 1,1 5,1" />
            <polyline points="13,9 13,13 9,13" />
            <line x1="1" y1="1" x2="6" y2="6" />
            <line x1="13" y1="13" x2="8" y2="8" />
          </svg>
        )}
      </button>
    </div>
  )
}

interface Props {
  roomName: string
  session: ChimeSession
  onLeave: () => void
}

export function VideoCall({ roomName, session, onLeave }: Props) {
  const { tiles, muted, videoOff, status, toggleMute, toggleVideo, leaveSession, bindVideoElement } =
    session

  const [pipMode, setPipMode] = useState<PipTile>(null)

  const togglePip = useCallback((tile: 'local' | 'remote') => {
    setPipMode(prev => (prev === tile ? null : tile))
  }, [])

  const handleLeave = async () => {
    await leaveSession()
    onLeave()
  }

  const [capturing, setCapturing] = useState(false)

  const handleCapture = useCallback(async () => {
    try {
      setCapturing(true)
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      const track = stream.getVideoTracks()[0]
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const imageCapture = new ImageCapture(track) as any
      const bitmap = await imageCapture.grabFrame()
      track.stop()

      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(bitmap, 0, 0)

      const link = document.createElement('a')
      link.download = `meeting-capture-${Date.now()}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch {
      // user cancelled or permission denied — silently ignore
    } finally {
      setCapturing(false)
    }
  }, [])

  return (
    <div className="call-container">
      <header className="call-header">
        <div className="call-header-left">
          <div className="brand-mark compact" aria-label="NamiTech">
            <img src={namitechLogo} alt="NamiTech" className="brand-mark-logo" />
            <span className="brand-mark-text">NamiTech</span>
          </div>
          <span className="room-name">
            Room: <strong>{roomName}</strong>
          </span>
        </div>
        {status === 'connecting' && <span className="badge-connecting">Connecting…</span>}
        {status === 'connected' && <span className="badge-connected">● Live</span>}
      </header>

      <div className={`videos-grid${pipMode ? ' has-pip' : ''}`}>
        {pipMode === 'remote' ? (
          // Local is expanded, remote is PIP — render expanded first so PIP floats on top
          <>
            <VideoTile
              key="local"
              tileId={tiles.localTileId}
              label="You"
              isLocal
              onTogglePip={() => togglePip('local')}
              bindVideoElement={bindVideoElement}
            />
            <VideoTile
              key="remote"
              tileId={tiles.remoteTileId}
              label="Remote"
              isPip
              onTogglePip={() => togglePip('remote')}
              bindVideoElement={bindVideoElement}
            />
          </>
        ) : (
          // Default: remote expanded (or normal), local is PIP when pipMode === 'local'
          <>
            <VideoTile
              key="remote"
              tileId={tiles.remoteTileId}
              label="Remote"
              onTogglePip={() => togglePip('remote')}
              bindVideoElement={bindVideoElement}
            />
            <VideoTile
              key="local"
              tileId={tiles.localTileId}
              label="You"
              isLocal
              isPip={pipMode === 'local'}
              onTogglePip={() => togglePip('local')}
              bindVideoElement={bindVideoElement}
            />
          </>
        )}
      </div>

      <div className="controls">
        <button className="ctrl-btn" onClick={handleCapture} disabled={capturing} title="Capture screen">
          <span className="ctrl-icon">{capturing ? '⏳' : '📸'}</span>
          <span className="ctrl-label">{capturing ? 'Capturing…' : 'Capture'}</span>
        </button>
        <button className={`ctrl-btn${muted ? ' off' : ''}`} onClick={toggleMute} title={muted ? 'Unmute' : 'Mute'}>
          <span className="ctrl-icon">{muted ? '🔇' : '🔊'}</span>
          <span className="ctrl-label">{muted ? 'Unmute' : 'Mute'}</span>
        </button>
        <button
          className={`ctrl-btn${videoOff ? ' off' : ''}`}
          onClick={toggleVideo}
          title={videoOff ? 'Start Camera' : 'Stop Camera'}
        >
          <span className="ctrl-icon">{videoOff ? '📵' : '📷'}</span>
          <span className="ctrl-label">{videoOff ? 'Start Video' : 'Stop Video'}</span>
        </button>
        <button className="ctrl-btn leave" onClick={handleLeave} title="Leave call">
          <span className="ctrl-icon">📴</span>
          <span className="ctrl-label">Leave</span>
        </button>
      </div>
    </div>
  )
}
