import { useEffect, useMemo, useRef, useState } from 'react'
import { askAIWaiter } from '../lib/aiService.js'
import { trackChatMessage, trackChatOpen } from '../lib/analytics.js'

const SUGGESTED_QUESTIONS = ['Any vegan options?', "What's the bestseller?", 'Allergen-free dishes?']

function buildWelcomeMessage(restaurantName) {
  return {
    role: 'assistant',
    content: `Hi! I'm your AI waiter 👋 Ask me anything about ${restaurantName || 'this restaurant'}'s menu — ingredients, spice levels, what's vegan, or what goes well together!`,
  }
}

function SendIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M12 5v14m0-14 6 6m-6-6-6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  )
}

function Chatbot({ isOpen, onClose, restaurantId, menuData, restaurantName, prefillMessage }) {
  const [messages, setMessages] = useState([buildWelcomeMessage(restaurantName)])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef(0)
  const messagesContainerRef = useRef(null)
  const bottomRef = useRef(null)
  const wasOpenRef = useRef(false)

  useEffect(() => {
    setMessages((current) => {
      if (
        current.length === 1 &&
        current[0]?.role === 'assistant' &&
        current[0]?.content.includes("Hi! I'm your AI waiter")
      ) {
        return [buildWelcomeMessage(restaurantName)]
      }

      return current
    })
  }, [restaurantName])

  useEffect(() => {
    if (!isOpen) {
      setDragOffset(0)
      setIsDragging(false)
      return
    }

    if (prefillMessage) {
      setInput(prefillMessage)
    }
  }, [isOpen, prefillMessage])

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      trackChatOpen(restaurantId).catch(() => {})
    }

    wasOpenRef.current = isOpen
  }, [isOpen, restaurantId])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [isOpen, messages, loading])

  const sendMessage = async (overrideMessage) => {
    const nextInput = String(overrideMessage ?? input).trim()

    if (!nextInput || loading) {
      return
    }

    const userMsg = { role: 'user', content: nextInput }
    const historyForAI = [...messages, userMsg]

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      trackChatMessage(restaurantId, nextInput).catch(() => {})
      const response = await askAIWaiter(menuData, historyForAI, nextInput)
      setMessages((prev) => [...prev, { role: 'assistant', content: response }])
    } finally {
      setLoading(false)
    }
  }

  const handleSuggestedQuestion = async (question) => {
    setInput(question)
    await sendMessage(question)
  }

  const handleTouchStart = (event) => {
    dragStartRef.current = event.touches[0]?.clientY || 0
    setIsDragging(true)
  }

  const handleTouchMove = (event) => {
    if (!isDragging) {
      return
    }

    const currentY = event.touches[0]?.clientY || 0
    const nextOffset = Math.max(0, currentY - dragStartRef.current)
    setDragOffset(nextOffset)
  }

  const handleTouchEnd = () => {
    setIsDragging(false)

    if (dragOffset > 80) {
      setDragOffset(0)
      onClose?.()
      return
    }

    setDragOffset(0)
  }

  const drawerStyle = useMemo(
    () => ({
      transform: isOpen ? `translateY(${dragOffset}px)` : 'translateY(100%)',
      transition: isDragging ? 'none' : 'transform 0.3s ease-out',
    }),
    [dragOffset, isDragging, isOpen],
  )

  return (
    <>
      <style>{`
        @keyframes chatbot-typing {
          0%, 80%, 100% { transform: scale(0); opacity: 0.5; }
          40% { transform: scale(1); opacity: 1; }
        }
        .chatbot-typing-dot {
          animation: chatbot-typing 1.4s infinite ease-in-out both;
        }
        .chatbot-typing-dot:nth-child(1) { animation-delay: -0.32s; }
        .chatbot-typing-dot:nth-child(2) { animation-delay: -0.16s; }
        .chatbot-pulse-dot {
          animation: chatbot-pulse 2s infinite;
        }
        @keyframes chatbot-pulse {
          0% { box-shadow: 0 0 0 0 rgba(29, 158, 117, 0.7); }
          70% { box-shadow: 0 0 0 6px rgba(29, 158, 117, 0); }
          100% { box-shadow: 0 0 0 0 rgba(29, 158, 117, 0); }
        }
      `}</style>

      <div className="fixed inset-0 z-[80]" style={{ display: isOpen ? 'block' : 'none' }}>
        <button type="button" aria-label="Close AI waiter" className="absolute inset-0 bg-black/45" onClick={onClose} />

        <div
          className="absolute bottom-0 left-0 w-full rounded-t-[24px] bg-white shadow-[0px_-8px_24px_rgba(0,0,0,0.12)]"
          style={{ ...drawerStyle, height: '78%' }}
        >
          <div className="flex h-full flex-col">
            <div
              className="flex w-full cursor-pointer justify-center pb-2 pt-3 touch-pan-y"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <div className="h-1 w-10 rounded-full bg-[#dddddd]" />
            </div>

            <div className="flex shrink-0 items-center justify-between border-b border-[#e5e2e1] px-4 pb-4">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#86f8c9] to-[#7bf8a1] text-[20px] shadow-sm">
                  🤖
                  <div className="chatbot-pulse-dot absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#1D9E75]" />
                </div>
                <div>
                  <h2 className="text-[18px] font-semibold text-[#1c1b1b]">AI Waiter</h2>
                  <p className="text-[12px] text-[#6d7a73]">{restaurantName || 'Restaurant'} • Knows full menu</p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f0eded] text-[#1c1b1b]"
              >
                ×
              </button>
            </div>

            <div ref={messagesContainerRef} className="hide-scrollbar flex-1 overflow-y-auto px-4 py-6">
              <div className="flex flex-col gap-5">
                {messages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}-${message.content.slice(0, 24)}`}
                    className={`flex flex-col gap-1 ${message.role === 'user' ? 'self-end' : 'self-start'} max-w-[90%]`}
                  >
                    <div
                      className={`p-3 text-[14px] leading-snug shadow-sm ${
                        message.role === 'user'
                          ? 'rounded-[16px_16px_4px_16px] bg-[#1D9E75] text-white'
                          : 'rounded-[16px_16px_16px_4px] bg-[#F5F5F5] text-[#1A1A1A]'
                      }`}
                    >
                      {message.content}
                    </div>
                  </div>
                ))}

                {loading ? (
                  <div className="flex max-w-[85%] flex-col gap-1 self-start">
                    <div className="flex h-10 w-16 items-center justify-center gap-1 rounded-[16px_16px_16px_4px] bg-[#F5F5F5] p-4 shadow-sm">
                      <div className="chatbot-typing-dot h-2 w-2 rounded-full bg-[#6d7a73]" />
                      <div className="chatbot-typing-dot h-2 w-2 rounded-full bg-[#6d7a73]" />
                      <div className="chatbot-typing-dot h-2 w-2 rounded-full bg-[#6d7a73]" />
                    </div>
                  </div>
                ) : null}

                <div ref={bottomRef} />
              </div>
            </div>

            <div className="shrink-0 border-t border-[#e5e2e1] bg-white pt-2 shadow-[0px_-4px_16px_rgba(0,0,0,0.05)]">
              <div className="hide-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
                {SUGGESTED_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => handleSuggestedQuestion(question)}
                    className="shrink-0 whitespace-nowrap rounded-full border border-[#bccac1] bg-[#f0eded] px-4 py-1.5 text-[13px] text-[#1c1b1b] shadow-sm transition-colors active:bg-[#e5e2e1]"
                  >
                    {question}
                  </button>
                ))}
              </div>

              <div className="flex items-end gap-2 px-4 pb-4">
                <div className="flex min-h-[48px] flex-1 items-end rounded-2xl border border-[#bccac1] bg-[#f0eded] px-4 py-3 focus-within:border-[#00694c] focus-within:ring-1 focus-within:ring-[#00694c]">
                  <textarea
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        sendMessage()
                      }
                    }}
                    placeholder="Ask about any dish..."
                    rows="1"
                    className="hide-scrollbar max-h-24 w-full resize-none border-none bg-transparent p-0 text-[15px] text-[#1c1b1b] placeholder:text-[#6d7a73] outline-none focus:ring-0"
                  />
                </div>
                <button
                  type="button"
                  aria-label="Send message"
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || loading}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1D9E75] text-white shadow-md transition-transform active:scale-95 disabled:opacity-50"
                >
                  <SendIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Chatbot
