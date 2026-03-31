import { useState } from 'react'
import { useChimeSession } from './hooks/useChimeSession'
import { LobbyForm } from './components/LobbyForm'
import { VideoCall } from './components/VideoCall'
import type { JoinInfo } from './api/chimeApi'
import './App.css'

function App() {
  const [roomName, setRoomName] = useState('')
  const session = useChimeSession()

  const handleJoin = async (name: string, joinInfo: JoinInfo) => {
    setRoomName(name)
    await session.startSession(joinInfo)
  }

  const handleLeave = () => {
    setRoomName('')
  }

  if (session.status === 'idle' || session.status === 'error') {
    return <LobbyForm onJoin={handleJoin} error={session.errorMsg} />
  }

  return (
    <>
      <VideoCall roomName={roomName} session={session} onLeave={handleLeave} />
    </>
  )
}

export default App
