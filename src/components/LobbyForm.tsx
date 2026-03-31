import { useState } from 'react'
import { createRoom, joinRoom } from '../api/chimeApi'
import type { JoinInfo } from '../api/chimeApi'
import namitechLogo from '../assets/namitech.svg'

interface Props {
  onJoin: (roomName: string, joinInfo: JoinInfo) => void
  error?: string | null
}

export function LobbyForm({ onJoin, error }: Props) {
  const [userId, setUserId] = useState('')
  const [roomName, setRoomName] = useState('')
  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const handleSubmit = async (action: 'create' | 'join') => {
    setFormError(null)
    if (!userId.trim() || !roomName.trim()) {
      setFormError('Please enter both a name and a room name.')
      return
    }
    setLoading(true)
    try {
      const joinInfo =
        action === 'create'
          ? await createRoom(roomName.trim(), userId.trim())
          : await joinRoom(roomName.trim(), userId.trim())
      onJoin(roomName.trim(), joinInfo)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const displayError = formError ?? error

  return (
    <div className="lobby">
      <div className="brand-mark" aria-label="NamiTech">
        <img src={namitechLogo} alt="NamiTech" className="brand-mark-logo" />
        <span className="brand-mark-text">NamiTech</span>
      </div>
      <h1 className="lobby-title">App Video Call</h1>
      <div className="lobby-card">
        <div className="lobby-field">
          <label htmlFor="userId">Your Name</label>
          <input
            id="userId"
            type="text"
            placeholder="e.g. Alice"
            value={userId}
            onChange={e => setUserId(e.target.value)}
            disabled={loading}
          />
        </div>
        <div className="lobby-field">
          <label htmlFor="roomName">Room Name</label>
          <input
            id="roomName"
            type="text"
            placeholder="e.g. demo-room"
            value={roomName}
            onChange={e => setRoomName(e.target.value)}
            disabled={loading}
            onKeyDown={e => e.key === 'Enter' && handleSubmit('join')}
          />
        </div>
        {displayError && <p className="error-msg">{displayError}</p>}
        <div className="lobby-actions">
          <button className="btn btn-primary" onClick={() => handleSubmit('create')} disabled={loading}>
            {loading ? 'Please wait…' : 'Create Room'}
          </button>
          <button className="btn btn-secondary" onClick={() => handleSubmit('join')} disabled={loading}>
            {loading ? 'Please wait…' : 'Join Room'}
          </button>
        </div>
        <p className="lobby-hint">
          First person: <strong>Create Room</strong>. Second person: same room name →{' '}
          <strong>Join Room</strong>.
        </p>
      </div>
    </div>
  )
}
