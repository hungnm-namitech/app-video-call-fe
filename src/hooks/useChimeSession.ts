import { useCallback, useRef, useState } from 'react'
import {
  ConsoleLogger,
  DefaultDeviceController,
  DefaultMeetingSession,
  LogLevel,
  MeetingSessionConfiguration,
} from 'amazon-chime-sdk-js'
import type { VideoTileState } from 'amazon-chime-sdk-js'
import type { JoinInfo } from '../api/chimeApi'

export type SessionStatus = 'idle' | 'connecting' | 'connected' | 'error'

export interface ChimeSession {
  status: SessionStatus
  errorMsg: string | null
  tiles: { localTileId: number | null; remoteTileId: number | null }
  muted: boolean
  videoOff: boolean
  startSession: (joinInfo: JoinInfo) => Promise<void>
  toggleMute: () => void
  toggleVideo: () => Promise<void>
  leaveSession: () => Promise<void>
  bindVideoElement: (tileId: number, el: HTMLVideoElement | null) => void
}

export function useChimeSession(): ChimeSession {
  const sessionRef = useRef<DefaultMeetingSession | null>(null)
  const audioElRef = useRef<HTMLAudioElement | null>(null)

  const [status, setStatus] = useState<SessionStatus>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [tiles, setTiles] = useState<{ localTileId: number | null; remoteTileId: number | null }>({
    localTileId: null,
    remoteTileId: null,
  })
  const [muted, setMuted] = useState(false)
  const [videoOff, setVideoOff] = useState(false)

  const startSession = useCallback(async (joinInfo: JoinInfo) => {
    setStatus('connecting')
    setErrorMsg(null)
    try {
      const logger = new ConsoleLogger('ChimeDemo', LogLevel.WARN)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const deviceController = new DefaultDeviceController(logger)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config = new MeetingSessionConfiguration(joinInfo.meeting as any, joinInfo.attendee as any)
      const session = new DefaultMeetingSession(config, logger, deviceController)
      sessionRef.current = session

      // Hidden audio element to receive remote audio
      if (!audioElRef.current) {
        const el = document.createElement('audio')
        el.autoplay = true
        document.body.appendChild(el)
        audioElRef.current = el
      }
      await session.audioVideo.bindAudioElement(audioElRef.current)

      // Tile lifecycle observer
      session.audioVideo.addObserver({
        videoTileDidUpdate(tileState: VideoTileState) {
          if (tileState.tileId == null || tileState.isContent) return
          setTiles(prev =>
            tileState.localTile
              ? { ...prev, localTileId: tileState.tileId! }
              : { ...prev, remoteTileId: tileState.tileId! },
          )
        },
        videoTileWasRemoved(tileId: number) {
          setTiles(prev => ({
            localTileId: prev.localTileId === tileId ? null : prev.localTileId,
            remoteTileId: prev.remoteTileId === tileId ? null : prev.remoteTileId,
          }))
        },
        audioVideoDidStart() {
          setStatus('connected')
        },
        audioVideoDidStop() {
          setTiles({ localTileId: null, remoteTileId: null })
        },
      })

      // Start audio input
      const audioInputs = await session.audioVideo.listAudioInputDevices()
      if (audioInputs.length > 0) {
        await session.audioVideo.startAudioInput(audioInputs[0].deviceId)
      }

      // Begin meeting session
      session.audioVideo.start()

      // Start local video
      const videoInputs = await session.audioVideo.listVideoInputDevices()
      if (videoInputs.length > 0) {
        await session.audioVideo.startVideoInput(videoInputs[0].deviceId)
        session.audioVideo.startLocalVideoTile()
      }
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start session')
    }
  }, [])

  const toggleMute = useCallback(() => {
    const av = sessionRef.current?.audioVideo
    if (!av) return
    if (muted) {
      av.realtimeUnmuteLocalAudio()
    } else {
      av.realtimeMuteLocalAudio()
    }
    setMuted(v => !v)
  }, [muted])

  const toggleVideo = useCallback(async () => {
    const av = sessionRef.current?.audioVideo
    if (!av) return
    if (videoOff) {
      const inputs = await av.listVideoInputDevices()
      if (inputs.length > 0) {
        await av.startVideoInput(inputs[0].deviceId)
        av.startLocalVideoTile()
      }
    } else {
      av.stopLocalVideoTile()
      await av.stopVideoInput()
    }
    setVideoOff(v => !v)
  }, [videoOff])

  const leaveSession = useCallback(async () => {
    const av = sessionRef.current?.audioVideo
    if (!av) return
    av.stopLocalVideoTile()
    try {
      await av.stopVideoInput()
    } catch {
      /* ignore */
    }
    try {
      await av.stopAudioInput()
    } catch {
      /* ignore */
    }
    av.stop()
    sessionRef.current = null
    if (audioElRef.current) {
      document.body.removeChild(audioElRef.current)
      audioElRef.current = null
    }
    setTiles({ localTileId: null, remoteTileId: null })
    setMuted(false)
    setVideoOff(false)
    setStatus('idle')
  }, [])

  const bindVideoElement = useCallback((tileId: number, el: HTMLVideoElement | null) => {
    if (!sessionRef.current || !el) return
    sessionRef.current.audioVideo.bindVideoElement(tileId, el)
  }, [])

  return {
    status,
    errorMsg,
    tiles,
    muted,
    videoOff,
    startSession,
    toggleMute,
    toggleVideo,
    leaveSession,
    bindVideoElement,
  }
}
