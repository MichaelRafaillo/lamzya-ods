import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import ChatMarkdown from '../../components/assistant/ChatMarkdown'
import TypedMarkdown from '../../components/assistant/TypedMarkdown'
import ZyraThinking from '../../components/assistant/ZyraThinking'
import Alert from '../../components/ui/Alert'
import Spinner from '../../components/ui/Spinner'
import { AI_ASSISTANT, AI_CHAT_SUGGESTIONS } from '../../constants/aiAssistant'
import { canManageAiSettings } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import aiChatService from '../../services/aiChatService'
import aiSettingsService from '../../services/aiSettingsService'
import { getFormErrorMessage } from '../../utils/userFormValidation'

const MAX_MESSAGE_LENGTH = 4000

function formatRelativeTime(value) {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const diffMs = date.getTime() - Date.now()
  const absSeconds = Math.round(Math.abs(diffMs) / 1000)

  if (absSeconds < 45) return 'Just now'

  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

  if (absSeconds < 3600) return formatter.format(Math.round(diffMs / 60000), 'minute')
  if (absSeconds < 86400) return formatter.format(Math.round(diffMs / 3600000), 'hour')
  if (absSeconds < 604800) return formatter.format(Math.round(diffMs / 86400000), 'day')

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  })
}

function conversationLabel(conversation) {
  if (!conversation) return 'New chat'
  return conversation.title?.trim() || `Chat #${conversation.id}`
}

function ZyraMark({ size = 'md' }) {
  const box =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl text-xl'
      : size === 'sm'
        ? 'h-7 w-7 rounded-lg text-sm'
        : 'h-8 w-8 rounded-xl text-sm'

  return (
    <div
      className={`shrink-0 flex items-center justify-center bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 ${box}`}
      aria-hidden="true"
    >
      <Icon icon="heroicons-solid:bolt" />
    </div>
  )
}

export default function AssistantPage() {
  const { user } = useAuth()
  const toast = useToast()
  const confirm = useConfirm()
  const messagesEndRef = useRef(null)
  const messagesContainerRef = useRef(null)
  const textareaRef = useRef(null)
  const stickToBottomRef = useRef(true)
  const threadRequestIdRef = useRef(0)
  const skipThreadReloadForIdRef = useRef(null)
  const sendingRef = useRef(false)
  const replyGenerationRef = useRef(0)
  const loadingOlderRef = useRef(false)
  const hasMoreMessagesRef = useRef(false)

  const [status, setStatus] = useState(null)
  const [statusLoading, setStatusLoading] = useState(true)
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [hasMoreMessages, setHasMoreMessages] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [draft, setDraft] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [loadingThread, setLoadingThread] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [sending, setSending] = useState(false)
  const [typingMessageId, setTypingMessageId] = useState(null)
  const [listError, setListError] = useState('')
  const [threadError, setThreadError] = useState('')
  const [sendError, setSendError] = useState('')
  const [failedDraft, setFailedDraft] = useState('')
  const [mobileShowHistory, setMobileShowHistory] = useState(false)
  const [copiedId, setCopiedId] = useState(null)

  const activeConversation = useMemo(
    () => conversations.find((item) => item.id === activeId) || null,
    [conversations, activeId],
  )

  const remainingChars = MAX_MESSAGE_LENGTH - draft.length
  const draftTooLong = remainingChars < 0
  const isReplying = sending || Boolean(typingMessageId)
  const canCompose = Boolean(status?.is_ready) && !isReplying && !creating
  const showEmptyThread =
    !loadingThread && messages.length === 0 && !threadError && !isReplying

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    if (!stickToBottomRef.current) return
    messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' })
  }, [])

  const finishReplyCycle = useCallback((generation) => {
    if (generation !== replyGenerationRef.current) return
    setTypingMessageId(null)
    sendingRef.current = false
    setSending(false)
    requestAnimationFrame(() => textareaRef.current?.focus())
  }, [])

  const handleTypingProgress = useCallback(() => {
    scrollToBottom('auto')
  }, [scrollToBottom])

  const handleTypingComplete = useCallback(
    (messageId, generation) => {
      if (generation !== replyGenerationRef.current) return
      setMessages((prev) =>
        prev.map((message) =>
          message.id === messageId ? { ...message, animateIn: false } : message,
        ),
      )
      finishReplyCycle(generation)
    },
    [finishReplyCycle],
  )

  const resizeTextarea = useCallback(() => {
    const node = textareaRef.current
    if (!node) return
    node.style.height = '0px'
    node.style.height = `${Math.min(Math.max(node.scrollHeight, 24), 140)}px`
  }, [])

  useEffect(() => {
    resizeTextarea()
  }, [draft, resizeTextarea])

  useEffect(() => {
    document.body.classList.add('zyra-page')
    return () => {
      document.body.classList.remove('zyra-page')
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadStatus() {
      setStatusLoading(true)
      try {
        const next = await aiSettingsService.status()
        if (active) setStatus(next)
      } catch {
        if (active) {
          setStatus({
            is_enabled: false,
            has_api_key: false,
            is_ready: false,
            model: null,
          })
        }
      } finally {
        if (active) setStatusLoading(false)
      }
    }

    loadStatus()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadConversations() {
      setLoadingList(true)
      setListError('')
      try {
        const response = await aiChatService.list({ per_page: 50 })
        if (!active) return
        const items = response.data || []
        setConversations(items)
        if (items.length > 0) {
          setActiveId((current) => current ?? items[0].id)
        }
      } catch (err) {
        if (active) {
          setListError(
            getFormErrorMessage(err, 'Failed to load conversations.') ||
              'Failed to load conversations.',
          )
        }
      } finally {
        if (active) setLoadingList(false)
      }
    }

    loadConversations()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    hasMoreMessagesRef.current = hasMoreMessages
  }, [hasMoreMessages])

  useEffect(() => {
    if (!activeId) {
      setMessages([])
      setHasMoreMessages(false)
      setThreadError('')
      setLoadingThread(false)
      return undefined
    }

    if (skipThreadReloadForIdRef.current === activeId) {
      skipThreadReloadForIdRef.current = null
      return undefined
    }

    const requestId = threadRequestIdRef.current + 1
    threadRequestIdRef.current = requestId
    let active = true

    async function loadThread() {
      setLoadingThread(true)
      setThreadError('')
      setSendError('')
      setHasMoreMessages(false)

      try {
        const response = await aiChatService.show(activeId, { per_page: 40 })
        if (!active || threadRequestIdRef.current !== requestId) return
        const conversation = response.data || {}
        setMessages(conversation.messages || [])
        setHasMoreMessages(Boolean(response.meta?.messages?.has_more))
        stickToBottomRef.current = true
        requestAnimationFrame(() => scrollToBottom('auto'))
      } catch (err) {
        if (!active || threadRequestIdRef.current !== requestId) return
        setThreadError(
          getFormErrorMessage(err, 'Failed to load conversation.') ||
            'Failed to load conversation.',
        )
        setMessages([])
        setHasMoreMessages(false)
      } finally {
        if (active && threadRequestIdRef.current === requestId) {
          setLoadingThread(false)
        }
      }
    }

    loadThread()
    return () => {
      active = false
    }
  }, [activeId, scrollToBottom])

  useEffect(() => {
    scrollToBottom()
  }, [sending, typingMessageId, scrollToBottom])

  const loadOlderMessages = useCallback(async () => {
    if (!activeId || loadingOlderRef.current || !hasMoreMessagesRef.current) return

    const oldestId = messages[0]?.id
    if (!oldestId || typeof oldestId !== 'number') return

    const node = messagesContainerRef.current
    const previousHeight = node?.scrollHeight ?? 0
    const previousTop = node?.scrollTop ?? 0

    loadingOlderRef.current = true
    setLoadingOlder(true)

    try {
      const response = await aiChatService.listMessages(activeId, {
        before_id: oldestId,
        per_page: 40,
      })
      const older = Array.isArray(response.data) ? response.data : []
      setHasMoreMessages(Boolean(response.meta?.has_more))

      if (older.length > 0) {
        setMessages((prev) => {
          const existing = new Set(prev.map((item) => item.id))
          const unique = older.filter((item) => !existing.has(item.id))
          return unique.length ? [...unique, ...prev] : prev
        })

        requestAnimationFrame(() => {
          const container = messagesContainerRef.current
          if (!container) return
          container.scrollTop = container.scrollHeight - previousHeight + previousTop
        })
      } else {
        setHasMoreMessages(false)
      }
    } catch (err) {
      toast.fromError(err, 'Failed to load older messages.')
    } finally {
      loadingOlderRef.current = false
      setLoadingOlder(false)
    }
  }, [activeId, messages, toast])

  const handleMessagesScroll = () => {
    const node = messagesContainerRef.current
    if (!node) return
    const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight
    stickToBottomRef.current = distanceFromBottom < 96

    if (node.scrollTop <= 72) {
      loadOlderMessages()
    }
  }

  const selectConversation = (id) => {
    if (sendingRef.current || typingMessageId) {
      toast.warning('Wait for Zyra to finish replying before switching chats.')
      return
    }
    setActiveId(id)
    setMobileShowHistory(false)
    setSendError('')
    setFailedDraft('')
  }

  const handleNewConversation = async () => {
    if (sendingRef.current || typingMessageId || creating) return
    setCreating(true)
    setSendError('')
    setFailedDraft('')

    try {
      const conversation = await aiChatService.create()
      skipThreadReloadForIdRef.current = conversation.id
      setConversations((prev) => [conversation, ...prev])
      setActiveId(conversation.id)
      setMessages([])
      setHasMoreMessages(false)
      setThreadError('')
      setMobileShowHistory(false)
      stickToBottomRef.current = true
      requestAnimationFrame(() => textareaRef.current?.focus())
    } catch (err) {
      toast.fromError(err, 'Failed to start a chat.')
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteConversation = async (conversation, event) => {
    event?.stopPropagation?.()
    if (!conversation?.id || isReplying || deletingId) return

    const label = conversationLabel(conversation)

    try {
      await confirm({
        title: 'Delete chat permanently',
        message: `Delete "${label}"? Messages in this chat will be permanently removed and cannot be recovered.`,
        confirmText: 'Delete forever',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          setDeletingId(conversation.id)
          try {
            const response = await aiChatService.remove(conversation.id)
            setConversations((prev) => prev.filter((item) => item.id !== conversation.id))
            if (activeId === conversation.id) {
              setActiveId(null)
              setMessages([])
              setHasMoreMessages(false)
              setThreadError('')
              setSendError('')
              setFailedDraft('')
            }
            toast.fromResponse(response, { fallback: 'Chat permanently deleted.' })
          } finally {
            setDeletingId(null)
          }
        },
      })
    } catch (err) {
      setDeletingId(null)
      if (err) toast.fromError(err, 'Failed to delete chat.')
    }
  }

  const upsertConversationSummary = (conversation) => {
    setConversations((prev) => {
      const others = prev.filter((item) => item.id !== conversation.id)
      return [
        {
          id: conversation.id,
          title: conversation.title,
          created_at: conversation.created_at,
          updated_at: conversation.updated_at,
        },
        ...others,
      ]
    })
  }

  const sendContent = async (rawContent) => {
    const content = rawContent.trim()
    if (!content || sendingRef.current || typingMessageId || creating) return

    if (!status?.is_ready) {
      setSendError(
        `${AI_ASSISTANT.name} is not ready. An administrator must enable OpenAI and save an API key.`,
      )
      return
    }

    if (content.length > MAX_MESSAGE_LENGTH) {
      setSendError(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`)
      return
    }

    let conversationId = activeId
    const tempId = `temp-user-${Date.now()}`
    const generation = replyGenerationRef.current + 1
    replyGenerationRef.current = generation

    sendingRef.current = true
    setSending(true)
    setTypingMessageId(null)
    setSendError('')
    setFailedDraft('')
    setThreadError('')
    stickToBottomRef.current = true

    try {
      if (!conversationId) {
        const conversation = await aiChatService.create()
        conversationId = conversation.id
        skipThreadReloadForIdRef.current = conversationId
        setConversations((prev) => [conversation, ...prev])
        setActiveId(conversationId)
      }

      setDraft('')
      setMessages((prev) => [...prev, { id: tempId, role: 'user', content, pending: true }])

      const result = await aiChatService.sendMessage(conversationId, content)
      if (generation !== replyGenerationRef.current) return

      const { user_message: userMessage, assistant_message: assistantMessage, conversation } =
        result
      const toolsUsed = Array.isArray(result.tools_used) ? result.tools_used : []
      const guardrails = result.guardrails && typeof result.guardrails === 'object' ? result.guardrails : {}

      setMessages((prev) => {
        const withoutTemp = prev.filter((message) => message.id !== tempId)
        return [
          ...withoutTemp,
          userMessage,
          {
            ...assistantMessage,
            tools_used: toolsUsed,
            guardrails,
            animateIn: true,
          },
        ]
      })
      setTypingMessageId(assistantMessage.id)
      setSending(false)
      upsertConversationSummary(conversation)
      try {
        const nextStatus = await aiSettingsService.status()
        setStatus(nextStatus)
      } catch {
        // Status refresh is best-effort after a successful send.
      }
    } catch (err) {
      if (generation !== replyGenerationRef.current) return
      setMessages((prev) => prev.filter((message) => message.id !== tempId))
      setDraft(content)
      setFailedDraft(content)
      const message =
        getFormErrorMessage(err, 'Failed to send message.') || 'Failed to send message.'
      setSendError(message)
      toast.fromError(err, message)
      if (err.response?.status === 429) {
        try {
          const nextStatus = await aiSettingsService.status()
          setStatus(nextStatus)
        } catch {
          // ignore
        }
      }
      finishReplyCycle(generation)
    }
  }

  const handleSend = (event) => {
    event.preventDefault()
    sendContent(draft)
  }

  const handleRetry = () => {
    if (failedDraft) sendContent(failedDraft)
  }

  const handleCopy = async (message) => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedId(message.id)
      window.setTimeout(() => {
        setCopiedId((current) => (current === message.id ? null : current))
      }, 1500)
    } catch {
      toast.fromError(new Error('Copy failed'), 'Could not copy message.')
    }
  }

  const handleSuggestion = (text) => {
    if (!canCompose) return
    sendContent(text)
  }

  return (
    <div className="assistant-shell card">
      <div className="card-body">
        <div className="zyra-shell-row">
          {/* History */}
          <div
            role="complementary"
            aria-label="Chat history"
            className={`zyra-history-pane ${mobileShowHistory ? 'is-mobile-open' : ''}`}
          >
            <div className="zyra-history-top">
              <div className="zyra-history-brand">
                <ZyraMark size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {AI_ASSISTANT.name}
                  </div>
                  <div className="text-[11px] text-slate-500">{AI_ASSISTANT.tagline}</div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-dark btn-sm w-full inline-flex items-center justify-center gap-2"
                onClick={handleNewConversation}
                disabled={creating || isReplying}
              >
                {creating ? (
                  <Spinner size="sm" label="Creating" />
                ) : (
                  <Icon icon="heroicons-outline:plus" className="text-base" />
                )}
                New chat
              </button>
            </div>

            <div className="zyra-history-list">
              <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Recent
              </p>

              {loadingList ? (
                <div className="flex items-center gap-2 px-2 py-3 text-sm text-slate-500">
                  <Spinner size="sm" label="Loading" />
                  Loading...
                </div>
              ) : null}

              {listError ? (
                <Alert variant="danger" className="!py-2 !px-3 text-xs">
                  {listError}
                </Alert>
              ) : null}

              {!loadingList && !listError && conversations.length === 0 ? (
                <p className="px-2 py-3 text-xs text-slate-500">No chats yet.</p>
              ) : null}

              {conversations.map((conversation) => {
                const selected = activeId === conversation.id
                const deleting = deletingId === conversation.id
                return (
                  <div
                    key={conversation.id}
                    className={`zyra-history-item ${selected ? 'is-selected' : ''} ${
                      isReplying || deleting ? 'opacity-60' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectConversation(conversation.id)}
                      disabled={isReplying || deleting}
                      className="zyra-history-item-body disabled:cursor-not-allowed"
                    >
                      <div className="text-sm text-slate-800 dark:text-slate-100 line-clamp-2 leading-snug">
                        {conversationLabel(conversation)}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        {formatRelativeTime(conversation.updated_at || conversation.created_at)}
                      </div>
                    </button>
                    <button
                      type="button"
                      title="Delete permanently"
                      aria-label={`Delete ${conversationLabel(conversation)} permanently`}
                      disabled={isReplying || Boolean(deletingId)}
                      onClick={(event) => handleDeleteConversation(conversation, event)}
                      className="zyra-history-item-delete"
                      style={selected || deleting ? { opacity: 1 } : undefined}
                    >
                      {deleting ? (
                        <Spinner size="sm" label="Deleting" />
                      ) : (
                        <Icon icon="heroicons-outline:trash" className="text-sm" />
                      )}
                    </button>
                  </div>
                )
              })}
            </div>

            <div className="zyra-history-bottom">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500">Status</span>
                <span
                  className={
                    status?.is_ready
                      ? 'font-medium text-success-600'
                      : 'font-medium text-warning-600'
                  }
                >
                  {statusLoading ? '…' : status?.is_ready ? 'Online' : 'Offline'}
                </span>
              </div>
              {canManageAiSettings(user) ? (
                <Link
                  to={ROUTES.AI_SETTINGS}
                  className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 hover:text-primary-500"
                >
                  <Icon icon="heroicons-outline:cog" className="text-sm" />
                  AI settings
                </Link>
              ) : null}
            </div>
          </div>

          {/* Chat pane — always visible on md+, and on mobile when history is closed */}
          <div
            role="main"
            className={`zyra-chat-pane ${mobileShowHistory ? 'is-mobile-hidden' : ''}`}
          >
            <header className="zyra-thread-header">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-600"
                  onClick={() => setMobileShowHistory(true)}
                  aria-label="Open chat history"
                >
                  <Icon icon="heroicons-outline:menu-alt-2" className="text-base" />
                </button>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {showEmptyThread ? AI_ASSISTANT.name : conversationLabel(activeConversation)}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {status?.is_ready
                      ? [
                          status.model || 'OpenAI',
                          status.timezone || null,
                          status.rate_limits
                            ? `${status.rate_limits.messages_remaining}/${status.rate_limits.messages_per_day} msgs left today`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')
                      : 'Waiting for OpenAI setup'}
                  </div>
                </div>
              </div>
              <div className="zyra-thread-actions">
                {activeConversation ? (
                  <button
                    type="button"
                    className="zyra-thread-action zyra-thread-action-danger"
                    onClick={(event) => handleDeleteConversation(activeConversation, event)}
                    disabled={isReplying || Boolean(deletingId)}
                    title="Delete chat permanently"
                    aria-label="Delete chat permanently"
                  >
                    {deletingId === activeConversation.id ? (
                      <Spinner size="sm" label="Deleting" />
                    ) : (
                      <Icon icon="heroicons-outline:trash" className="text-sm" />
                    )}
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  className="zyra-thread-action"
                  onClick={handleNewConversation}
                  disabled={creating || isReplying}
                >
                  <Icon icon="heroicons-outline:pencil-alt" className="text-sm" />
                  <span className="hidden sm:inline">New</span>
                </button>
              </div>
            </header>

            {!statusLoading && !status?.is_ready ? (
              <div className="px-4 pt-3">
                <Alert variant="warning">
                  <p className="font-medium">{AI_ASSISTANT.name} is offline</p>
                  <p className="mt-1 text-sm">
                    {!status?.has_api_key
                      ? 'Add an OpenAI API key in settings.'
                      : 'Enable the assistant in AI settings.'}
                    {canManageAiSettings(user) ? (
                      <>
                        {' '}
                        <Link to={ROUTES.AI_SETTINGS} className="underline font-medium">
                          Open settings
                        </Link>
                      </>
                    ) : null}
                  </p>
                </Alert>
              </div>
            ) : null}

            <div
              ref={messagesContainerRef}
              onScroll={handleMessagesScroll}
              className="zyra-messages-scroll"
            >
              <div className={`zyra-messages-inner ${showEmptyThread ? 'is-empty' : ''}`}>
                {loadingOlder ? (
                  <div className="flex items-center justify-center gap-2 pb-4 text-xs text-slate-500">
                    <Spinner size="sm" label="Loading older" />
                    Loading older messages…
                  </div>
                ) : null}

                {!loadingOlder && hasMoreMessages && messages.length > 0 ? (
                  <div className="flex justify-center pb-3">
                    <button
                      type="button"
                      onClick={loadOlderMessages}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline-offset-2 hover:underline"
                    >
                      Load older messages
                    </button>
                  </div>
                ) : null}

                {loadingThread ? (
                  <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
                    <Spinner size="md" label="Loading" />
                    Loading conversation...
                  </div>
                ) : null}

                {threadError ? <Alert variant="danger">{threadError}</Alert> : null}

                {showEmptyThread ? (
                  <div className="zyra-empty">
                    <ZyraMark size="lg" />
                    <h1 className="zyra-empty-title">Hi, I&apos;m {AI_ASSISTANT.name}</h1>
                    <p className="zyra-empty-copy">{AI_ASSISTANT.description}</p>

                    <div className="zyra-suggestions">
                      {AI_CHAT_SUGGESTIONS.map((item) => (
                        <button
                          key={item.title}
                          type="button"
                          disabled={!canCompose}
                          onClick={() => handleSuggestion(item.prompt)}
                          className="zyra-suggestion-card"
                        >
                          <span className="zyra-suggestion-card-inner">
                            <span className="zyra-suggestion-title">{item.title}</span>
                            <span className="zyra-suggestion-prompt">{item.prompt}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {!loadingThread && messages.length > 0 ? (
                  <div className="zyra-message-list">
                    {messages.map((message) => {
                      const isUser = message.role === 'user'
                      return (
                        <div key={message.id} className="zyra-message-row">
                          {isUser ? (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-600 text-xs font-semibold uppercase text-slate-700 dark:text-slate-100">
                              {(user?.name || 'U').slice(0, 1)}
                            </div>
                          ) : (
                            <ZyraMark size="md" />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="zyra-message-meta">
                              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                {isUser ? 'You' : AI_ASSISTANT.name}
                              </span>
                              {message.created_at ? (
                                <span className="text-[11px] text-slate-400">
                                  {formatRelativeTime(message.created_at)}
                                </span>
                              ) : null}
                            </div>
                            {isUser ? (
                              <div className="text-[15px] leading-7 text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">
                                {message.content}
                              </div>
                            ) : message.animateIn || typingMessageId === message.id ? (
                              <TypedMarkdown
                                content={message.content}
                                animate
                                onProgress={handleTypingProgress}
                                onComplete={() =>
                                  handleTypingComplete(message.id, replyGenerationRef.current)
                                }
                              />
                            ) : (
                              <ChatMarkdown content={message.content} />
                            )}
                            {!isUser && typingMessageId !== message.id && !message.animateIn ? (
                              <div className="zyra-message-actions">
                                {Array.isArray(message.tools_used) && message.tools_used.length > 0 ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                                    <Icon icon="heroicons-outline:database" className="text-sm" />
                                    Live data · {message.tools_used.join(', ')}
                                  </span>
                                ) : null}
                                {message.guardrails?.output_redacted ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-500/10 px-2 py-0.5 text-[11px] text-warning-700 dark:text-warning-400">
                                    <Icon icon="heroicons-outline:shield-check" className="text-sm" />
                                    Secrets redacted
                                  </span>
                                ) : null}
                                {message.guardrails?.tools_restricted ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-500/10 px-2 py-0.5 text-[11px] text-warning-700 dark:text-warning-400">
                                    <Icon icon="heroicons-outline:no-symbol" className="text-sm" />
                                    Tools restricted
                                  </span>
                                ) : null}
                                {message.guardrails?.blocked ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-danger-500/10 px-2 py-0.5 text-[11px] text-danger-700 dark:text-danger-400">
                                    <Icon icon="heroicons-outline:shield-exclamation" className="text-sm" />
                                    Blocked
                                  </span>
                                ) : null}
                                {message.guardrails?.injection_flagged ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-500/10 px-2 py-0.5 text-[11px] text-warning-700 dark:text-warning-400">
                                    <Icon icon="heroicons-outline:exclamation-triangle" className="text-sm" />
                                    Injection screened
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => handleCopy(message)}
                                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                                >
                                  <Icon
                                    icon={
                                      copiedId === message.id
                                        ? 'heroicons-outline:check'
                                        : 'heroicons-outline:clipboard'
                                    }
                                    className="text-sm"
                                  />
                                  {copiedId === message.id ? 'Copied' : 'Copy'}
                                </button>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      )
                    })}

                    {sending ? <ZyraThinking /> : null}
                  </div>
                ) : null}

                {!loadingThread && messages.length === 0 && sending ? (
                  <div style={{ paddingTop: '1rem' }}>
                    <ZyraThinking />
                  </div>
                ) : null}

                <div ref={messagesEndRef} />
              </div>
            </div>

            <div className="zyra-composer-footer">
              <div className="zyra-composer-footer-inner">
                {sendError ? (
                  <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-danger-500/30 bg-danger-500/5 px-3 py-2">
                    <p className="text-sm text-danger-500 flex-1">{sendError}</p>
                    {failedDraft ? (
                      <button
                        type="button"
                        className="text-xs font-semibold underline text-slate-700 dark:text-slate-200"
                        onClick={handleRetry}
                        disabled={isReplying}
                      >
                        Retry
                      </button>
                    ) : null}
                  </div>
                ) : null}

                <form onSubmit={handleSend} className="zyra-composer">
                  <div className="zyra-composer-box">
                    <div className="zyra-composer-fields">
                      <textarea
                        ref={textareaRef}
                        rows={1}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        placeholder={
                          status?.is_ready
                            ? `Message ${AI_ASSISTANT.name}…`
                            : `${AI_ASSISTANT.name} is offline`
                        }
                        disabled={!canCompose}
                        maxLength={MAX_MESSAGE_LENGTH + 200}
                        className="zyra-composer-input"
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault()
                            if (canCompose && draft.trim() && !draftTooLong) {
                              event.currentTarget.form?.requestSubmit()
                            }
                          }
                        }}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!canCompose || !draft.trim() || draftTooLong}
                      className="zyra-composer-send"
                      aria-label="Send message"
                    >
                      {isReplying ? (
                        <Spinner size="sm" label="Replying" />
                      ) : (
                        <Icon icon="heroicons-solid:arrow-up" className="text-base" />
                      )}
                    </button>
                  </div>
                </form>

                <p className="zyra-composer-hint">
                  {draftTooLong
                    ? `${Math.abs(remainingChars)} characters over limit`
                    : `Enter to send · Shift+Enter for new line · ${AI_ASSISTANT.name} can make mistakes — verify stock, orders, and discounts in admin.`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
