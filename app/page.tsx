'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, RotateCcw, Loader2 } from 'lucide-react'

interface Message {
  id: string
  content: string
  role: 'user' | 'assistant'
  timestamp: string
  isLoading?: boolean
}

const AGENT_ID = '69330215a7a2106e96801c49'
const WELCOME_MESSAGE = "Hi! I'm your assistant. How can I help you today?"

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string>('')
  const [userId, setUserId] = useState<string>('')
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Initialize session on mount
  useEffect(() => {
    const newSessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const newUserId = `user-${Math.random().toString(36).substr(2, 9)}`
    setSessionId(newSessionId)
    setUserId(newUserId)

    // Add welcome message
    setMessages([
      {
        id: `msg-${Date.now()}`,
        content: WELCOME_MESSAGE,
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    ])
  }, [])

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const formatTimestamp = (): string => {
    return new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!inputValue.trim() || isLoading) return

    // Add user message
    const userMessageId = `msg-${Date.now()}`
    const userMessage: Message = {
      id: userMessageId,
      content: inputValue,
      role: 'user',
      timestamp: formatTimestamp(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setIsLoading(true)

    // Add loading state message
    const loadingMessageId = `msg-loading-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      {
        id: loadingMessageId,
        content: '',
        role: 'assistant',
        timestamp: formatTimestamp(),
        isLoading: true,
      },
    ])

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: AGENT_ID,
          user_id: userId,
          session_id: sessionId,
        }),
      })

      const data = await response.json()

      // Remove loading message and add actual response
      setMessages((prev) =>
        prev.filter((msg) => msg.id !== loadingMessageId)
      )

      // Extract response text with multiple fallback strategies
      let responseText = ''

      if (data.success && data.response) {
        // Try to extract from various possible response structures
        responseText =
          data.response?.response ??
          data.response?.message ??
          data.response?.text ??
          data.response?.result ??
          (typeof data.response === 'string' ? data.response : '') ??
          data.raw_response ??
          'Unable to process response'
      } else if (data.raw_response) {
        // Fallback to raw response if JSON parsing failed
        responseText = data.raw_response
      } else {
        responseText =
          data.error?.message || 'Unable to process your request'
      }

      const assistantMessage: Message = {
        id: `msg-${Date.now()}`,
        content: responseText,
        role: 'assistant',
        timestamp: formatTimestamp(),
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      // Remove loading message on error
      setMessages((prev) =>
        prev.filter((msg) => msg.id !== loadingMessageId)
      )

      const errorMessage: Message = {
        id: `msg-${Date.now()}`,
        content:
          'Sorry, I encountered an error. Please try again.',
        role: 'assistant',
        timestamp: formatTimestamp(),
      }

      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleNewChat = () => {
    const newSessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    setSessionId(newSessionId)
    setMessages([
      {
        id: `msg-${Date.now()}`,
        content: WELCOME_MESSAGE,
        role: 'assistant',
        timestamp: formatTimestamp(),
      },
    ])
    setInputValue('')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Chat Assistant</h1>
          <Button
            onClick={handleNewChat}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            New Chat
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === 'user'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-2xl rounded-lg px-4 py-3 ${
                    message.role === 'user'
                      ? 'bg-indigo-500 text-white rounded-br-none'
                      : 'bg-white text-slate-900 border border-slate-200 rounded-bl-none'
                  }`}
                >
                  {message.isLoading ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-sm">Thinking...</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.content}
                      </p>
                      <p
                        className={`text-xs mt-2 ${
                          message.role === 'user'
                            ? 'text-indigo-100'
                            : 'text-slate-500'
                        }`}
                      >
                        {message.timestamp}
                      </p>
                    </>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
      </div>

      {/* Input Section */}
      <div className="bg-white border-t border-slate-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <form onSubmit={sendMessage} className="flex gap-3">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type your message..."
              disabled={isLoading}
              className="flex-1 rounded-lg border-slate-300 focus:border-indigo-500 focus:ring-indigo-500"
            />
            <Button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-full w-12 h-12 p-0 flex items-center justify-center"
              size="icon"
            >
              <Send className="w-5 h-5" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
