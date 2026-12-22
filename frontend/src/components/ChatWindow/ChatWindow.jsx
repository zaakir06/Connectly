
import { useEffect, useRef, useState } from "react";
import {
  Phone,
  Video,
  MoreVertical,
  Smile,
  Send,
  Reply,
  Trash2,
  X
} from "lucide-react";

import { apiRequest, getToken } from "../../services/api";
import socket from "../../services/socket";
import "./ChatWindow.css";

function ChatWindow({
  selectedChat,
  onMessageSent,
  onPresenceChanged
}) {
  const [chatMessages, setChatMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [sending, setSending] = useState(false);
  const [messageReceipts, setMessageReceipts] = useState({});
  const [animatedReadMessages, setAnimatedReadMessages] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [openMessageMenuId, setOpenMessageMenuId] = useState(null);

  const messagesEndRef = useRef(null);

  // LOAD MESSAGES AND LOGGED-IN USER
  useEffect(() => {
    if (!selectedChat?.id) return;

    let isActive = true;

    const loadMessages = async () => {
      try {
        const [messageData, userData] = await Promise.all([
          apiRequest(`/conversations/${selectedChat.id}/messages`),
          apiRequest("/auth/me")
        ]);

        if (!isActive) return;

        const messages = Array.isArray(messageData.messages)
          ? messageData.messages
          : [];

        setChatMessages(messages);
        setCurrentUserId(userData.user.id);

        const savedReceipts = {};

        messages.forEach((message) => {
          if (message.senderId !== userData.user.id) {
            socket.emit("message:delivered", {
              messageId: message.id
            });
          }

          const receipts =
            message.MessageReceipts || [];

          const hasReadReceipt = receipts.some(
            (receipt) => receipt.readAt
          );

          const hasDeliveredReceipt = receipts.some(
            (receipt) => receipt.deliveredAt
          );

          if (hasReadReceipt) {
            savedReceipts[message.id] = "read";
          } else if (hasDeliveredReceipt) {
            savedReceipts[message.id] = "delivered";
          }
        });

        setMessageReceipts(savedReceipts);

        await apiRequest(
          `/conversations/${selectedChat.id}/read`,
          { method: "POST" }
        );
      } catch (error) {
        console.error("Failed to load messages:", error.message);
      }
    };

    setChatMessages([]);
    setMessageReceipts({});
    setAnimatedReadMessages([]);
    setReplyingTo(null);

    loadMessages();

    return () => {
      isActive = false;
    };
  }, [selectedChat?.id]);

  // AUTO SCROLL
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [chatMessages]);

  // SOCKET EVENTS connects with chat
  
  // SOCKET EVENTS connects with chat
  useEffect(() => {
    if (!selectedChat?.id) return;

    socket.auth = {
      token: getToken()
    };

    const joinChat = () => {
      socket.emit("conversation:join", selectedChat.id, (response) => {
        if (response && !response.ok) {
          console.error(
            "Unable to join conversation:",
            response.message
          );
        }
      });
    };

    // RECEIVE NEW MESSAGES
    const handleNewMessage = (data) => {
      const message = data;

      if (!message?.id) return;

      setChatMessages((previous) => {
        if (previous.some((item) => item.id === message.id)) {
          return previous;
        }

        return [...previous, message];
      });

      // Update conversation preview
      onMessageSent?.(selectedChat.id, message);

      if (message.senderId !== currentUserId) {
        socket.emit("message:delivered", {
          messageId: message.id
        });

        apiRequest(`/conversations/${selectedChat.id}/read`, {
          method: "POST"
        }).catch((error) => {
          console.error("Failed to mark messages as read:", error.message);
        });
      }
    };

    const handlePresenceChanged = (data) => {
      if (data.userId === currentUserId) return;

      onPresenceChanged?.(
        data.userId,
        data.isOnline,
        data.lastSeenAt || null
      );
    };

    const handleMessageReceipt = (data) => {
      if (!data.messageId) return;

      setMessageReceipts((previous) => ({
        ...previous,
        [data.messageId]: data.status
      }));

      if (data.status === "read") {
        setAnimatedReadMessages((previous) =>
          previous.includes(data.messageId)
            ? previous
            : [...previous, data.messageId]
        );
      }
    };

    // RECEIVE DELETED MESSAGE
    const handleMessageDeleted = (data) => {
      if (data.conversationId !== selectedChat.id) return;

      setChatMessages((previous) =>
        previous.map((message) =>
          message.id === data.id
            ? {
                ...message,
                content: null,
                deletedAt: data.deletedAt
              }
            : message
        )
      );

      setReplyingTo((previous) =>
        previous?.id === data.id ? null : previous
      );
    };

    const handleConnectionError = (error) => {
      console.error("Socket connection error:", error.message);
    };

    socket.on("connect", joinChat);
    socket.on("message:new", handleNewMessage);
    socket.on("presence:changed", handlePresenceChanged);
    socket.on("message:receipt", handleMessageReceipt);
    socket.on("connect_error", handleConnectionError);
    socket.on("message:deleted", handleMessageDeleted);

    if (!socket.connected) {
      socket.connect();
    } else {
      joinChat();
    }

    return () => {
      socket.emit("conversation:leave", selectedChat.id);

      socket.off("connect", joinChat);
      socket.off("message:new", handleNewMessage);
      socket.off("presence:changed", handlePresenceChanged);
      socket.off("message:receipt", handleMessageReceipt);
      socket.off("connect_error", handleConnectionError);
      socket.off("message:deleted", handleMessageDeleted);
    };
  }, [
    selectedChat?.id,
    currentUserId,
    onPresenceChanged,
    onMessageSent
  ]);


  if (!selectedChat) return null;

  // SELECT MESSAGE TO REPLY TO
  const handleReply = (message) => {
    setReplyingTo(message);
  };

  // CANCEL REPLY
  const cancelReply = () => {
    setReplyingTo(null);
  };

  // SEND MESSAGE
  const handleSendMessage = async () => {
    const trimmedMessage = messageText.trim();

    if (!trimmedMessage || sending) return;

    try {
      setSending(true);

      const response = await apiRequest(
        `/conversations/${selectedChat.id}/messages`,
        {
          method: "POST",
          body: JSON.stringify({
            content: trimmedMessage,
            replyToId: replyingTo?.id || null
          })
        }
      );

      const newMessage = response.message;

      if (newMessage) {
        setChatMessages((previous) => {
          if (previous.some((item) => item.id === newMessage.id)) {
            return previous;
          }

          return [...previous, newMessage];
        });

        onMessageSent?.(selectedChat.id, newMessage);
      }

      setMessageText("");
      setReplyingTo(null);
    } catch (error) {
      console.error("Failed to send message:", error.message);
      alert(error.message);
    } finally {
      setSending(false);
    }
  };
  // DELETE MESSAGE FOR EVERYONE
const handleDeleteMessage = async (messageId) => {
  const confirmed = window.confirm(
    "Are you sure you want to delete this message for everyone?"
  );

  if (!confirmed) return;

  try {
    await apiRequest(`/messages/${messageId}`, {
      method: "DELETE"
    });

  } catch (error) {
    console.error("Failed to delete message:", error.message);
    alert(error.message);
  }
};

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  // MESSAGE RECEIPT STATUS
  const getMessageStatus = (message) => {
    const status = messageReceipts[message.id];

    if (status === "read") {
      const shouldAnimate = animatedReadMessages.includes(message.id);

      return (
        <span
          className={`read-ticks ${shouldAnimate ? "animate" : ""}`}
          key={`${message.id}-${shouldAnimate}`}
        >
          ✓✓
        </span>
      );
    }

    if (status === "delivered") {
      return <span className="delivered-ticks">✓✓</span>;
    }

    return <span className="sent-tick">✓</span>;
  };

  return (
    <div className="chat-window">

      {/* CHAT HEADER */}
      <div className="chat-window-header">
        <div className="group-header-info">
          {selectedChat.image ? (
            <img
              src={selectedChat.image}
              alt={selectedChat.name}
              className="group-header-avatar"
            />
          ) : (
            <div className="group-header-avatar">
              {selectedChat.initials}
            </div>
          )}

          <div>
            <h3>{selectedChat.name}</h3>

            <p>
              {selectedChat.isOnline
                ? "Online"
                : selectedChat.lastSeenAt
                  ? `Last seen ${new Date(
                      selectedChat.lastSeenAt
                    ).toLocaleString()}`
                  : selectedChat.group
                    ? "Group"
                    : "Offline"}
            </p>
          </div>
        </div>

        <div className="header-actions">
          <button type="button" aria-label="Voice call">
            <Phone />
          </button>

          <button type="button" aria-label="Video call">
            <Video />
          </button>

          <button type="button" aria-label="More options">
            <MoreVertical />
          </button>
        </div>
      </div>

      {/* MESSAGES */}
      <div className="messages-area">
        {chatMessages.length > 0 ? (
          chatMessages.map((message) => {
            const isSent = message.senderId === currentUserId;
            const isDeleted = Boolean(message.deletedAt);

            return (
              <div
                key={message.id}
                className={`message ${
                  isSent ? "sent" : "received"
                }`}
              >
                <div className="message-content">

                  {!isSent && (
                    <span className="message-sender">
                      {message.sender?.name || "User"}
                    </span>
                  )}

                  {/* ORIGINAL MESSAGE PREVIEW */}
                  {message.replyTo && (
                    <div className="reply-original-message">
                      <span>
                        {message.replyTo.senderId === currentUserId
                          ? "You"
                          : message.replyTo.sender?.name || "Original message"}
                      </span>

                      <p>{message.replyTo.content}</p>
                    </div>
                  )}
                       {isSent && !isDeleted && (
                     <button
                      type="button"
                      className="reply-message-button"
                       title="Delete for everyone"
                       onClick={() => handleDeleteMessage(message.id)}>
                           <Trash2 size={14} />
                        </button>
                        )}

                  <div className="message-bubble">
                    {isDeleted
                      ? "This message was deleted."
                      : message.content}
                  </div>

                  <div className="message-footer">
                    <span className="message-time">
                      {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </span>

                    {isSent && !isDeleted && (
                      <span className="message-status">
                        {getMessageStatus(message)}
                      </span>
                    )}

                    {!isDeleted && (
                      <button
                        type="button"
                        className="reply-message-button"
                        title="Reply to message"
                        onClick={() => handleReply(message)}
                      >
                        <Reply size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty-chat">
            <h3>{selectedChat.name}</h3>
            <p>No messages yet. Start a conversation!</p>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* MESSAGE COMPOSER */}
      <div className="message-composer">

        {/* REPLY PREVIEW */}
        {replyingTo && (
          <div className="reply-composer-preview">
            <div className="reply-composer-content">
              <span>
                Replying to{" "}
                {replyingTo.senderId === currentUserId
                  ? "yourself"
                  : replyingTo.sender?.name || "message"}
              </span>

              <p>{replyingTo.content}</p>
            </div>

            <button
              type="button"
              onClick={cancelReply}
              title="Cancel reply"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <input
          type="text"
          placeholder="Type a message..."
          value={messageText}
          onChange={(event) => setMessageText(event.target.value)}
          onKeyDown={handleKeyDown}
        />

        <button
          type="button"
          className="composer-icon"
          aria-label="Emoji"
        >
          <Smile />
        </button>

        <button
          type="button"
          className="send-button"
          onClick={handleSendMessage}
          disabled={sending || !messageText.trim()}
          aria-label="Send message"
        >
          <Send size={17} />
        </button>
      </div>
    </div>
  );
}

export default ChatWindow;
