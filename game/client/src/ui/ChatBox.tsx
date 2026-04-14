import { FormEvent, useEffect, useState } from 'react';

import { socketClient } from '../network/socketClient';
import { useGameStore } from '../store/gameStore';

function parsePrivateMessage(value: string) {
  if (!value.startsWith('/w ')) {
    return null;
  }
  const [, targetId, ...rest] = value.split(' ');
  const message = rest.join(' ').trim();
  if (!targetId || !message) {
    return null;
  }
  return { targetId, message };
}

export function ChatBox() {
  const messages = useGameStore((state) => state.chatMessages);
  const chatFocused = useGameStore((state) => state.chatFocused);
  const setChatFocused = useGameStore((state) => state.setChatFocused);
  const setControlsLocked = useGameStore((state) => state.setControlsLocked);
  const [value, setValue] = useState('');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Enter') {
        return;
      }
      if (!chatFocused) {
        setChatFocused(true);
        setControlsLocked(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [chatFocused, setChatFocused, setControlsLocked]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setChatFocused(false);
      setControlsLocked(false);
      return;
    }
    const privateMessage = parsePrivateMessage(trimmed);
    if (privateMessage) {
      socketClient.sendChat(privateMessage.message, privateMessage.targetId);
    } else {
      socketClient.sendChat(trimmed);
    }
    setValue('');
    setChatFocused(false);
    setControlsLocked(false);
  };

  return (
    <div className="chat-box">
      <div className="chat-log">
        {messages.map((message) => (
          <div key={message.id} className={`chat-line chat-line-${message.channel}`}>
            <span className="chat-author">{message.senderName}</span>
            <span>{message.channel === 'private' ? ' (whisper)' : ''}: </span>
            <span>{message.message}</span>
          </div>
        ))}
      </div>
      {chatFocused && (
        <form onSubmit={submit}>
          <input
            autoFocus
            className="chat-input"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onBlur={() => {
              setChatFocused(false);
              setControlsLocked(false);
            }}
            placeholder="Type message or /w <playerId> <message>"
          />
        </form>
      )}
    </div>
  );
}
